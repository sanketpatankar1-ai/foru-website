"""Run repository checks without deploying or contacting external services."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PYTHON = sys.executable
COMMANDS = [
    [PYTHON, 'scripts/check-content.py'],
    [PYTHON, 'scripts/check-hero-lock.py'],
    [PYTHON, 'scripts/build-public.py'],
    [PYTHON, '-m', 'unittest', 'discover', '-s', 'tests', '-v'],
    ['node', '--test', 'tests/inquiry/inquiry.test.mjs', 'tests/workers/worker.test.mjs'],
    ['node', 'scripts/check-story.cjs'],
    ['node', 'tests/frontend/demo-state.cjs'],
    ['node', '--test', 'tests/frontend/performance.test.cjs'],
    [PYTHON, 'scripts/build-public.py', '--production'],
    [PYTHON, 'scripts/check-seo.py'],
    [PYTHON, 'scripts/audit-project.py'],
]


def main():
    for command in COMMANDS:
        subprocess.run(command, cwd=ROOT, check=True)
    print('Local checks passed. No Git push or deployment performed.')


if __name__ == '__main__':
    main()
