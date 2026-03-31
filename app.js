const manifest = window.__MRI_MANIFEST__;

if (!manifest || !Array.isArray(manifest.series) || manifest.series.length === 0) {
  throw new Error("MRI manifest is missing or empty.");
}

const studyMeta = document.getElementById("study-meta");
const seriesList = document.getElementById("series-list");
const seriesTitle = document.getElementById("series-title");
const imageMeta = document.getElementById("image-meta");
const viewerImage = document.getElementById("viewer-image");
const canvasWrap = document.querySelector(".canvas-wrap");
const sliceSlider = document.getElementById("slice-slider");
const sliceLabel = document.getElementById("slice-label");
const prevButton = document.getElementById("prev-button");
const nextButton = document.getElementById("next-button");

let currentSeriesIndex = 0;
let currentImageIndex = 0;

studyMeta.textContent = `${manifest.format.type} • ${manifest.format.transferSyntaxName} • ${manifest.series.length} series`;

function renderSeriesList() {
  seriesList.innerHTML = "";
  manifest.series.forEach((series, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "series-button";
    if (index === currentSeriesIndex) {
      button.classList.add("active");
    }
    button.innerHTML = `<strong>${series.seriesDescription}</strong><span>${series.imageCount} images</span>`;
    button.addEventListener("click", () => {
      currentSeriesIndex = index;
      currentImageIndex = 0;
      render();
    });
    seriesList.appendChild(button);
  });
}

function metaPill(label, value) {
  const item = document.createElement("div");
  item.className = "meta-pill";
  item.textContent = `${label}: ${value}`;
  return item;
}

function renderImage() {
  const series = manifest.series[currentSeriesIndex];
  const image = series.images[currentImageIndex];

  seriesTitle.textContent = series.seriesDescription;
  viewerImage.src = image.path;
  viewerImage.alt = `${series.seriesDescription} slice ${currentImageIndex + 1}`;

  imageMeta.innerHTML = "";
  imageMeta.appendChild(metaPill("Modality", series.modality || "MR"));
  imageMeta.appendChild(metaPill("Size", `${series.columns} × ${series.rows}`));
  imageMeta.appendChild(metaPill("Slice", `${currentImageIndex + 1} / ${series.imageCount}`));

  sliceSlider.min = "1";
  sliceSlider.max = String(series.imageCount);
  sliceSlider.value = String(currentImageIndex + 1);
  sliceLabel.textContent = `Instance ${image.instanceNumber ?? currentImageIndex + 1}`;

  prevButton.disabled = currentImageIndex === 0;
  nextButton.disabled = currentImageIndex === series.imageCount - 1;
}

function render() {
  renderSeriesList();
  renderImage();
}

function stepSlice(direction) {
  const series = manifest.series[currentSeriesIndex];
  const nextIndex = Math.min(
    Math.max(currentImageIndex + direction, 0),
    series.imageCount - 1
  );
  if (nextIndex !== currentImageIndex) {
    currentImageIndex = nextIndex;
    renderImage();
  }
}

sliceSlider.addEventListener("input", () => {
  currentImageIndex = Number(sliceSlider.value) - 1;
  renderImage();
});

prevButton.addEventListener("click", () => {
  stepSlice(-1);
});

nextButton.addEventListener("click", () => {
  stepSlice(1);
});

canvasWrap.addEventListener(
  "wheel",
  (event) => {
    if (event.deltaY === 0) {
      return;
    }
    event.preventDefault();
    stepSlice(event.deltaY > 0 ? 1 : -1);
  },
  { passive: false }
);

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    stepSlice(-1);
  } else if (event.key === "ArrowRight") {
    stepSlice(1);
  } else if (event.key === "ArrowUp") {
    currentSeriesIndex = (currentSeriesIndex - 1 + manifest.series.length) % manifest.series.length;
    currentImageIndex = 0;
    render();
  } else if (event.key === "ArrowDown") {
    currentSeriesIndex = (currentSeriesIndex + 1) % manifest.series.length;
    currentImageIndex = 0;
    render();
  }
});

render();
