// 11. 컨테이너와 클라우드 네트워크 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("network", "container-cloud-net", {
  topics: {
    "netns-veth": "network namespace와 veth",
    "docker-network": "Linux bridge와 Docker 네트워크",
    "overlay": "overlay 네트워크(VXLAN)",
    "k8s-network": "Kubernetes 네트워크 모델(Pod, Service, CNI)",
    "ingress": "Ingress와 kube-proxy",
    "vpc": "클라우드 VPC(서브넷, 보안 그룹, NAT 게이트웨이)",
  },
  questions: [],
});
