// 오프라인 캐시용 서비스 워커를 등록합니다. 브라우저는 https와 localhost에서만 서비스 워커를 허용합니다.
(function () {
  "use strict";

  if (!("serviceWorker" in navigator)) return;
  const host = window.location.hostname;
  const secure = window.location.protocol === "https:" || host === "localhost" || host === "127.0.0.1";
  if (!secure) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((e) => {
      console.warn("[sw] 서비스 워커를 등록하지 못했습니다. 오프라인 캐시 없이 동작합니다.", e);
    });
  });
})();
