import { icon } from "./icons.js";
import { toast } from "./utils.js";

let stream;
let frameId;
let activeCallback;
let lastDetected = "";
let lastDetectedAt = 0;
let escapeHandler;
let zxingControls;
let zxingReader;
let zxingOpening = false;

function supportedFormats() {
  return [
    "aztec",
    "code_128",
    "code_39",
    "code_93",
    "codabar",
    "data_matrix",
    "ean_13",
    "ean_8",
    "itf",
    "pdf417",
    "qr_code",
    "upc_a",
    "upc_e",
  ];
}

function defaultOptions(options = {}) {
  return {
    title: "Escanear produto",
    eyebrow: "Leitor inteligente",
    message: "Aponte a câmera para o código de barras ou QR Code.",
    manualPlaceholder: "Código manual",
    submitLabel: "Usar código",
    ...options,
  };
}

function closeScanner() {
  cancelAnimationFrame(frameId);
  frameId = null;
  lastDetected = "";
  lastDetectedAt = 0;
  zxingControls?.stop?.();
  zxingControls = null;
  zxingReader?.reset?.();
  zxingReader = null;
  zxingOpening = false;
  if (escapeHandler) {
    document.removeEventListener("keydown", escapeHandler);
    window.removeEventListener("estoq:close-modal", closeScanner);
    escapeHandler = null;
  }
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  document.querySelector(".scanner-modal")?.remove();
}

function canUseCamera() {
  return Boolean(navigator.mediaDevices?.getUserMedia);
}

function canUseNativeDetection() {
  return "BarcodeDetector" in window;
}

function isSecureCameraContext() {
  return window.isSecureContext || ["localhost", "127.0.0.1"].includes(window.location.hostname);
}

function normalizeCode(value) {
  return String(value || "").trim();
}

function finishScan(value) {
  const code = normalizeCode(value);
  if (!code) return;

  const now = Date.now();
  if (code === lastDetected && now - lastDetectedAt < 1400) return;
  lastDetected = code;
  lastDetectedAt = now;

  closeScanner();
  activeCallback?.(code);
}

async function toggleTorch(button) {
  const track = stream?.getVideoTracks?.()[0];
  const capabilities = track?.getCapabilities?.();
  if (!track || !capabilities?.torch) {
    toast("Lanterna não disponível neste aparelho.", "warning");
    return;
  }

  const enabled = button.dataset.torch === "on";
  await track.applyConstraints({ advanced: [{ torch: !enabled }] });
  button.dataset.torch = enabled ? "off" : "on";
  button.classList.toggle("active", !enabled);
}

async function detectLoop(video, detector) {
  if (!stream) return;

  try {
    const codes = await detector.detect(video);
    if (codes.length) {
      finishScan(codes[0].rawValue);
      return;
    }
  } catch {
    closeScanner();
    toast("Não foi possível ler pela câmera. Digite o código manualmente.", "warning");
    return;
  }

  frameId = requestAnimationFrame(() => detectLoop(video, detector));
}

async function startCamera(video, torchButton) {
  stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();

  const track = stream.getVideoTracks?.()[0];
  const supportsTorch = Boolean(track?.getCapabilities?.().torch);
  torchButton.hidden = !supportsTorch;
}

async function startFallbackReader(video, message, torchButton) {
  try {
    zxingOpening = true;
    torchButton.hidden = true;
    message.textContent = "Abrindo leitor compatível com celular. Permita a câmera e aponte para o código.";
    const { BrowserMultiFormatReader } = await import("https://cdn.jsdelivr.net/npm/@zxing/browser@0.2.0/+esm");
    zxingReader = new BrowserMultiFormatReader();
    zxingControls = await zxingReader.decodeFromConstraints(
      {
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      video,
      (result) => {
        const text = result?.getText?.() || result?.text;
        if (text) finishScan(text);
      }
    );
    zxingOpening = false;
    message.textContent = "Câmera ativa. Aponte para o código e mantenha firme por alguns segundos.";
  } catch (error) {
    zxingOpening = false;
    console.warn("Leitor alternativo indisponível.", error);
    const denied = error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError";
    message.textContent = denied
      ? "Permita o acesso à câmera nas configurações do navegador ou use o campo manual abaixo."
      : "Não foi possível iniciar a leitura automática neste aparelho. Use o campo manual abaixo.";
  }
}

export async function openScanner(onDetect, options = {}) {
  activeCallback = onDetect;
  const config = defaultOptions(options);
  closeScanner();

  const modal = document.createElement("div");
  modal.className = "scanner-modal";
  modal.innerHTML = `
    <div class="scanner-panel">
      <div class="scanner-head">
        <div>
          <span class="eyebrow">${config.eyebrow}</span>
          <h2>${config.title}</h2>
        </div>
        <button class="icon-button" data-close title="Fechar">${icon("logout", 18)}</button>
      </div>
      <div class="camera-shell">
        <video playsinline muted></video>
        <div class="scan-frame">
          <span></span>
        </div>
        <button class="icon-button scanner-torch" type="button" data-torch="off" title="Lanterna">${icon("settings", 18)}</button>
      </div>
      <p class="muted scanner-message">${config.message}</p>
      <form class="manual-code-form">
        <input name="code" inputmode="numeric" autocomplete="off" placeholder="${config.manualPlaceholder}" />
        <button class="button primary" type="submit">${icon("scan", 18)} ${config.submitLabel}</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  escapeHandler = (event) => {
    if (event.key === "Escape") closeScanner();
  };
  document.addEventListener("keydown", escapeHandler);
  window.addEventListener("estoq:close-modal", closeScanner);
  modal.querySelector("[data-close]").addEventListener("click", closeScanner);
  modal.querySelector("[data-torch]").addEventListener("click", (event) => toggleTorch(event.currentTarget));
  modal.querySelector(".manual-code-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    finishScan(code);
  });

  const video = modal.querySelector("video");
  const message = modal.querySelector(".scanner-message");
  const torchButton = modal.querySelector(".scanner-torch");

  if (!isSecureCameraContext()) {
    message.textContent = "Abra o ESTOQ pelo endereço seguro do site para liberar a câmera.";
    torchButton.hidden = true;
    return;
  }

  if (!canUseCamera()) {
    message.textContent = "Este navegador não liberou a câmera. Abra pelo Safari ou Chrome, ou use o campo manual abaixo.";
    torchButton.hidden = true;
    return;
  }

  try {
    if (canUseNativeDetection()) {
      await startCamera(video, torchButton);
      const detector = new BarcodeDetector({ formats: supportedFormats() });
      message.textContent = "Câmera ativa. Aponte para o código de barras ou QR Code.";
      detectLoop(video, detector);
      return;
    }

    await startFallbackReader(video, message, torchButton);
  } catch (error) {
    console.warn("Câmera indisponível.", error);
    const denied = error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError";
    message.textContent = denied
      ? "Permita o acesso à câmera no navegador ou use o campo manual abaixo."
      : "Não foi possível abrir a câmera neste navegador. Abra pelo Safari ou Chrome, ou use o campo manual abaixo.";
    torchButton.hidden = true;
  }
}
