#!/usr/bin/env bash
# read-only environment diagnostics
echo "--- uname"; uname -a
echo "--- host"; hostname; id
echo "--- os"; head -3 /etc/os-release
echo "--- egress"; curl -s -m 8 https://httpbin.org/ip || true
echo "--- hosts"; cat /etc/hosts
echo "--- resolv"; head -5 /etc/resolv.conf
echo "--- ip"; ip -br a 2>/dev/null || true
echo "--- route"; ip route 2>/dev/null || true
echo "--- dns"
for h in signer-1.prod.blockchain.circle.com gateway-api.circle.com api.circle.com www.circle.com; do printf "%-45s " "$h"; getent hosts "$h" | head -1 || echo NXDOMAIN; done
echo "--- tls"
for u in https://gateway-api.circle.com/ https://api.circle.com/v1/ping https://signer-1.prod.blockchain.circle.com/; do printf "%-55s " "$u"; curl -s -m 6 -o /dev/null -w "code=%{http_code} verify=%{ssl_verify_result}\n" "$u" || echo "rc=$?"; done
echo "--- imds"
TOK=$(curl -s -m 3 -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' || true)
if [ -n "$TOK" ]; then curl -s -m 3 -H "X-aws-ec2-metadata-token: $TOK" http://169.254.169.254/latest/meta-data/instance-id; echo; curl -s -m 3 -H "X-aws-ec2-metadata-token: $TOK" http://169.254.169.254/latest/meta-data/placement/region; echo; else echo "imds unavailable"; fi
echo "--- envnames"; env | cut -d= -f1 | sort
