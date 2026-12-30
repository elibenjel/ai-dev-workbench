#!/usr/bin/env bash
set -euo pipefail
bin=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../bin" && pwd -P)/wbzip
root=$(mktemp -d /tmp/wbzip-test.XXXXXXXX)
name=${root##*/}-repo
repo="$root/$name"
working="/tmp/$name.zip"
stable="/tmp/$name-stable.zip"
trap 'rm -rf -- "$root"; rm -f -- "$working" "$stable"' EXIT
mkdir -p "$repo" "$root/not-git" "$root/nia-sante"
cd "$root/not-git"
[[ -z $("$bin") ]]
cd "$repo"
git init -q
git config user.name Fixture
git config user.email fixture@example.invalid
git config core.excludesFile "$root/global-ignore"
printf 'global.tmp\n' > "$root/global-ignore"
printf 'local.tmp\n' >> .git/info/exclude
printf 'ignored.tmp\ntracked.tmp\n' > .gitignore
printf 'omit.txt export-ignore\n' > .gitattributes
mkdir -p .opencode/{missions,work} sub folder
printf 'private' > .opencode/missions/m.md
printf 'private' > .opencode/work/w.md
printf 'base' > tracked.txt
printf 'tracked ignored' > tracked.tmp
printf 'removed' > removed.txt
printf 'inside' > folder/child.txt
printf 'omit' > omit.txt
printf 'space' > 'space name.txt'
printf 'dash' > ./-dash.txt
printf 'outside' > "$root/outside.txt"
ln -s "$root/outside.txt" link
git add .
git add -f tracked.tmp
git commit -qm base
printf 'modified' > tracked.txt
printf 'new' > new.txt
printf 'stage' > staged.txt
git add staged.txt
printf 'working staged' > staged.txt
rm removed.txt
touch ignored.tmp local.tmp global.tmp
status=$(git status --porcelain=v1 -uall)
cd sub
[[ $("$bin") == "$working" ]]
[[ $(unzip -p "$working" tracked.txt) == modified ]]
[[ $(unzip -p "$working" staged.txt) == 'working staged' ]]
[[ $(unzip -p "$working" tracked.tmp) == 'tracked ignored' ]]
[[ $(unzip -p "$working" 'space name.txt') == space ]]
unzip -Z1 "$working" | grep -Fx -- '-dash.txt' >/dev/null
[[ $(unzip -p "$working" link) == "$root/outside.txt" ]]
[[ $(unzip -p "$working" new.txt) == new ]]
[[ $(unzip -p "$working" omit.txt) == omit ]]
if unzip -Z1 "$working" | grep -Eq '(^|/)(ignored\.tmp|local\.tmp|global\.tmp|removed\.txt|\.opencode/(missions|work))($|/)'; then exit 1; fi
[[ $(stat -c %a "$working") == 600 ]]
[[ $("$bin" --committed) == "$stable" ]]
[[ $("$bin" --commited) == "$stable" ]]
[[ $(unzip -p "$stable" tracked.txt) == base ]]
[[ $(unzip -p "$stable" removed.txt) == removed ]]
if unzip -Z1 "$stable" | grep -Eq '(^|/)(new\.txt|staged\.txt|omit\.txt|\.opencode/(missions|work))($|/)'; then exit 1; fi
[[ $(git status --porcelain=v1 -uall) == "$status" ]]
cd "$repo"
rm new.txt
"$bin" >/dev/null
if unzip -Z1 "$working" | grep -Fxq new.txt; then exit 1; fi
before=$(sha256sum "$working")
printf 'secret.txt filter=crypt\n' >> .gitattributes
printf 'synthetic secret' > secret.txt
if "$bin" >/dev/null 2>&1; then exit 1; fi
[[ $(sha256sum "$working") == "$before" ]]
git add .gitattributes secret.txt
git commit -qm protected
if "$bin" --committed >/dev/null 2>&1; then exit 1; fi
git reset -q HEAD^
rm secret.txt
git restore .gitattributes
rm -r folder
mkdir "$root/external"
printf 'outside' > "$root/external/child.txt"
ln -s "$root/external" folder
if "$bin" >/dev/null 2>&1; then exit 1; fi
[[ $(sha256sum "$working") == "$before" ]]
# Isolate fixed NIA output names without touching any existing real export.
# Only the two output destinations differ from the production script.
sed 's|output="/tmp/|output="'"$root"'/|' "$bin" > "$root/wbzip-nia"
chmod +x "$root/wbzip-nia"
nbin="$root/wbzip-nia"
cd "$root/nia-sante"
git init -q
git config user.name Fixture
git config user.email fixture@example.invalid
cat > .gitattributes <<'ATTR'
.env* filter=crypt merge=crypt
.env.example !filter !merge
infra/keys/* filter=crypt merge=crypt
infra/terraform.tfvars filter=crypt merge=crypt
**/ssh_keys/**/* filter=crypt merge=crypt
*.pem filter=crypt merge=crypt
extra.txt filter=crypt-other
ATTR
mkdir -p apps/api infra/keys infra/nested ssh_keys/deep .harness .claude/worktrees .opencode/work
printf 'code' > code.ts
printf 'model' > .env.example
printf 'model nested' > apps/api/.env.example
for path in .env apps/api/.env.local infra/keys/key infra/terraform.tfvars ssh_keys/deep/key infra/nested/key.pem extra.txt .harness/report .claude/settings.local.json .claude/worktrees/file .opencode/work/notes; do
  printf 'SYNTHETIC_PROTECTED' > "$path"
done
git add .
git commit -qm base
# Simulate a decrypted checkout, untracked secrets, and attributes drift.
printf 'changed' > code.ts
printf 'SYNTHETIC_PROTECTED' > .env
printf 'SYNTHETIC_PROTECTED' > apps/api/.env.new
printf 'SYNTHETIC_PROTECTED' > infra/keys/.env.example
printf 'SYNTHETIC_PROTECTED' > 'odd [file].pem'
printf '# attributes removed locally\n' > .gitattributes
status=$(git status --porcelain=v1 -uall)
for mode in working committed; do
  if [[ $mode == working ]]; then
    archive=$("$nbin")
    [[ $(unzip -p "$archive" code.ts) == changed ]]
  else
    archive=$("$nbin" --committed)
    [[ $(unzip -p "$archive" code.ts) == code ]]
  fi
  [[ $(unzip -p "$archive" .env.example) == model ]]
  [[ $(unzip -p "$archive" apps/api/.env.example) == 'model nested' ]]
  if unzip -Z1 "$archive" | grep -Eq '(^|/)(\.env($|\.(local|new)$)|infra/keys/[^/]+|terraform\.tfvars$|ssh_keys/[^/]+|[^/]+\.pem$|extra\.txt$|\.harness/[^/]+|settings\.local\.json$|worktrees/[^/]+|\.opencode/work/[^/]+)'; then exit 1; fi
  unzip -p "$archive" > "$root/archive-content"
  if grep -q SYNTHETIC_PROTECTED "$root/archive-content"; then exit 1; fi
  [[ $(stat -c %a "$archive") == 600 ]]
done
[[ $(git status --porcelain=v1 -uall) == "$status" ]]
printf 'wbzip: fixtures PASS\n'
