# -*- coding: utf-8 -*-
# 生成女娲远程操控的 SSH ed25519 密钥对（OpenSSH 格式，与 ssh-keygen 产物兼容）
# 私钥：~/.ssh/rushi_nuwa_ed25519（无口令——供自动化远程使用，仅本机可用）
# 公钥：~/.ssh/rushi_nuwa_ed25519.pub → 放进目标机的 authorized_keys
import os
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization

ssh_dir = os.path.join(os.path.expanduser("~"), ".ssh")
os.makedirs(ssh_dir, exist_ok=True)
key_path = os.path.join(ssh_dir, "rushi_nuwa_ed25519")
pub_path = key_path + ".pub"

key = Ed25519PrivateKey.generate()
priv = key.private_bytes(
    serialization.Encoding.PEM,
    serialization.PrivateFormat.OpenSSH,
    serialization.NoEncryption(),
)
pub = key.public_key().public_bytes(
    serialization.Encoding.OpenSSH,
    serialization.PublicFormat.OpenSSH,
) + b" rushi-nuwa-laptop\n"

with open(key_path, "wb") as f:
    f.write(priv)
os.chmod(key_path, 0o600) if os.name != "nt" else None
with open(pub_path, "wb") as f:
    f.write(pub)

print("written: True")
print(pub.decode())
