FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        iproute2 iputils-ping traceroute mtr-tiny \
        tcpdump dnsutils curl netcat-openbsd \
        iptables nftables conntrack ethtool \
        python3 less ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /work
CMD ["bash"]
