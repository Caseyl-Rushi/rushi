# -*- coding: utf-8 -*-
# 女娲远程通道 v2：一次连接干一批活（低频·防限流）
# 用法: python ssh_nuwa2.py <本地ps1脚本路径>  [用户名=casey]
# 流程: SFTP 上传脚本到 Alienware → powershell 执行 → 回传 stdout/err/exit
import sys, os, time
import paramiko

HOST = "100.66.101.17"
PORT = 22
key_path = os.path.join(os.path.expanduser("~"), ".ssh", "rushi_nuwa_ed25519")

local_script = sys.argv[1]
user = sys.argv[2] if len(sys.argv) > 2 else "casey"
remote_name = sys.argv[3] if len(sys.argv) > 3 else "nuwa_task.ps1"
exec_cmd = sys.argv[4] if len(sys.argv) > 4 else ("powershell -NoProfile -ExecutionPolicy Bypass -File " + remote_name)

with open(local_script, "rb") as f:
    script_bytes = f.read()

key = paramiko.Ed25519Key.from_private_key_file(key_path)

def one_attempt():
    cli = paramiko.SSHClient()
    cli.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        cli.connect(HOST, PORT, username=user, pkey=key, timeout=15, banner_timeout=15, auth_timeout=15)
        sftp = cli.open_sftp()
        try:
            # 放在用户目录，避免 ProgramData 权限问题
            sftp.putfo(__import__("io").BytesIO(script_bytes), remote_name)
        finally:
            sftp.close()
        stdin, stdout, stderr = cli.exec_command(exec_cmd, timeout=300)
        out = stdout.read().decode("utf-8", "replace")
        err = stderr.read().decode("utf-8", "replace")
        code = stdout.channel.recv_exit_status()
        return code, out, err
    finally:
        cli.close()

last_exc = None
for attempt in range(2):
    try:
        code, out, err = one_attempt()
        last_exc = None
        break
    except Exception as e:
        last_exc = e
        time.sleep(10)
if last_exc is not None:
    raise last_exc

print("exit:", code)
if out:
    print("out:", out)
if err:
    print("err:", err)
