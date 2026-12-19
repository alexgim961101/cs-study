FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential gdb strace ltrace \
        procps psmisc sysstat lsof util-linux iproute2 \
        python3 less \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /work
CMD ["bash"]
