#!/usr/bin/env python3
"""Move work between main and the branches that hold only one folder. See docs/BRANCHES.md.

  publish BRANCH   put the branch's folder changes into main (runs npm test first)
  refresh BRANCH   bring main's changes to that folder into the branch (creates the branch the first time)
  --remote NAME    git remote (default origin)      --no-push   stop before pushing
"""
import argparse, os, re, shutil, subprocess, sys, tempfile

FOLDERS = {'graphics': 'city/graphics', 'cities': 'cities', 'towns': 'towns'}
MARK = 'Synced-main: '
ENV = {**os.environ, 'GIT_AUTHOR_NAME': 'branch-sync', 'GIT_AUTHOR_EMAIL': 'branch-sync@users.noreply.github.com',
       'GIT_COMMITTER_NAME': 'branch-sync', 'GIT_COMMITTER_EMAIL': 'branch-sync@users.noreply.github.com'}


def git(*args, check=True, cwd=None, text=None, env=None):
    r = subprocess.run(['git', *args], capture_output=True, text=True, cwd=cwd, input=text, env={**ENV, **(env or {})})
    if check and r.returncode:
        sys.exit(f"git {' '.join(args)}\n{r.stdout}{r.stderr}")
    return r


def out(*args, **kw):
    return git(*args, **kw).stdout.strip()


def folder_tree(commit, folder):
    r = git('rev-parse', '-q', '--verify', f'{commit}:{folder}', check=False)
    if r.returncode:
        sys.exit(f'{folder}/ is missing from {commit[:9]}; stopping so nothing is deleted.')
    return r.stdout.strip()


def merge_folder(base, ours, theirs):
    """Three-way merge of the same folder. Returns the merged tree."""
    b = out('commit-tree', base, '-m', 'base')
    o, t = (out('commit-tree', x, '-p', b, '-m', 'side') for x in (ours, theirs))
    r = git('merge-tree', '--write-tree', '--name-only', o, t, check=False)
    if r.returncode:
        sys.exit('Changed in both main and the branch, needs merging by hand:\n' + '\n'.join(r.stdout.split('\n')[1:]))
    return r.stdout.split('\n')[0]


def with_folder(commit_or_empty, folder, tree, extra=()):
    """The tree of a commit with one folder replaced (and extra files added)."""
    with tempfile.TemporaryDirectory() as d:
        env = {'GIT_INDEX_FILE': os.path.join(d, 'index')}
        if commit_or_empty:
            git('read-tree', commit_or_empty, env=env)
            git('rm', '-rqf', '--cached', '--ignore-unmatch', folder, env=env)
        git('read-tree', f'--prefix={folder}/', tree, env=env)
        for path, text in extra:
            blob = out('hash-object', '-w', '--stdin', text=text)
            git('update-index', '--add', '--cacheinfo', f'100644,{blob},{path}', env=env)
        return out('write-tree', env=env)


def branch_files(branch, folder):
    readme = (f'# {branch}\n\nThis branch holds only `{folder}/`. Push here and its changes go into `main`; nothing else in '
              '`main` is touched.\nDo not merge this branch with `git merge` or a pull request. See `docs/BRANCHES.md` on `main`.\n')
    flow = f'''name: Publish {branch} to main
on:
  push:
    branches: [{branch}]
permissions:
  contents: write
concurrency:
  group: publish-to-main
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: main
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: python3 tools/branch-sync.py publish {branch}
'''
    return [('README.md', readme), ('.github/workflows/publish.yml', flow), ('LICENSE', git('show', 'HEAD:LICENSE').stdout)]


def synced(tip):
    found = re.findall(rf'^{MARK}([0-9a-f]{{40}})$', out('log', '--format=%B', tip), re.M)
    if not found:
        sys.exit('This branch has no record of the main it came from.')
    return found[0]


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('action', choices=['publish', 'refresh'])
    a.add_argument('branch', choices=FOLDERS)
    a.add_argument('--remote', default='origin')
    a.add_argument('--no-push', action='store_true')
    a = a.parse_args()
    folder = FOLDERS[a.branch]
    git('fetch', '-q', a.remote, '+refs/heads/*:refs/remotes/%s/*' % a.remote)
    main_tip = out('rev-parse', f'{a.remote}/main')
    r = git('rev-parse', '-q', '--verify', f'{a.remote}/{a.branch}', check=False)
    tip = r.stdout.strip() if r.returncode == 0 else None

    if not tip:
        if a.action == 'publish':
            sys.exit(f'There is no {a.branch} branch yet. Run refresh first.')
        tree = with_folder(None, folder, folder_tree(main_tip, folder), branch_files(a.branch, folder))
        new = out('commit-tree', tree, '-m', f'Start {a.branch}: only {folder}/\n\n{MARK}{main_tip}')
        return push(a, new, a.branch)

    base = folder_tree(synced(tip), folder)
    ours, theirs = folder_tree(main_tip, folder), folder_tree(tip, folder)
    merged = merge_folder(base, ours, theirs)

    new_main = main_tip
    if a.action == 'publish':
        if merged == ours:
            print('Nothing new for main.')
        else:
            files = out('diff', '--name-only', ours, merged).split('\n')
            subject = out('log', '-1', '--format=%s', tip)
            new_main = out('commit-tree', with_folder(main_tip, folder, merged), '-p', main_tip,
                           '-m', f'{a.branch}: {subject}')
            check(new_main, [f'{folder}/{f}' for f in files])
            print(f'{len(files)} file(s) for main:', *(f'  {folder}/{f}' for f in files), sep='\n')
            push(a, new_main, 'main')
    if merged != theirs or new_main != synced(tip):
        tree = with_folder(tip, folder, merged)
        new = out('commit-tree', tree, '-p', tip, '-m', f'In step with main\n\n{MARK}{new_main}')
        push(a, new, a.branch)


def check(commit, files):
    d = tempfile.mkdtemp()
    try:
        git('worktree', 'add', '-q', '--detach', d, commit)
        root = out('rev-parse', '--show-toplevel')
        if os.path.isdir(os.path.join(root, 'node_modules')):
            os.symlink(os.path.join(root, 'node_modules'), os.path.join(d, 'node_modules'))
        for f in files:                      # the tests don't load every file
            if f.endswith(('.js', '.mjs')) and os.path.exists(os.path.join(d, f)):
                r = subprocess.run(['node', '--check', f], cwd=d, capture_output=True, text=True)
                if r.returncode:
                    sys.exit(f'{f} has a mistake in it, main was not changed:\n' + r.stderr[:1500])
        r = subprocess.run(['npm', 'test'], cwd=d, capture_output=True, text=True)
        if r.returncode:
            sys.exit('Checks failed, main was not changed:\n' + (r.stdout + r.stderr)[-3000:])
    finally:
        git('worktree', 'remove', '--force', d, check=False)
        shutil.rmtree(d, ignore_errors=True)


def push(a, commit, branch):
    if a.no_push:
        return print(f'Would push {commit[:9]} to {branch}')
    git('push', a.remote, f'{commit}:refs/heads/{branch}')
    print(f'Pushed {branch} at {commit[:9]}')


main()
