import sys
import subprocess

# Forward to .mjs counterpart
script_name = sys.argv[0].replace('.py', '.mjs')
cmd = ['node', script_name] + sys.argv[1:]
res = subprocess.run(cmd)
sys.exit(res.returncode)
