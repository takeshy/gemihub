import { adminText as tr } from "./i18n.js";

async function readMap(file) {
  if (!file) return undefined;
  if (file.size > 10_000_000) throw new Error(tr("地図は10 MB以内にしてください。"));
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function mountOfflineTowns({ api, run }) {
  const panel = document.getElementById("offline-towns");
  const select = panel.querySelector("#town-select");
  const form = panel.querySelector("form");
  const { townId, townName, townMap } = form.elements;
  const shops = panel.querySelector("#town-shops");
  const link = panel.querySelector("#town-public-link");
  const status = panel.querySelector("#town-result");
  let catalog, editing;

  const checkedIds = () => Array.from(shops.querySelectorAll("input:checked"), input => input.value);
  // keep: the operator's unsaved input for this same town survives a list reload.
  function edit(keep) {
    editing = catalog.areas.find(area => area.id === select.value);
    townId.readOnly = !!editing;
    townId.value = keep?.id ?? (editing?.id || "");
    townName.value = keep?.name ?? (editing?.name || "");
    townMap.required = !editing?.bounds && !editing?.map;
    if (!keep) townMap.value = "";
    const selected = keep?.shopIds ?? editing?.shopIds ?? [];
    shops.replaceChildren(...catalog.shops.map(shop => {
      const label = document.createElement("label");
      label.className = "check-field";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = shop.id;
      checkbox.checked = selected.includes(shop.id);
      label.append(checkbox, shop.name);
      return label;
    }));
    link.hidden = !editing?.home;
    if (editing?.home) link.href = new URL(editing.home, catalog.publicUrl).href;
    status.textContent = editing?.broken ? tr("この街の記録を読み込めません。地図とお店を選び直して公開すると上書きします。") : "";
  }
  async function refresh(id, keep) {
    catalog = await api("/api/offline-towns");
    select.replaceChildren(new Option(tr("新しい街を追加"), ""),
      ...catalog.areas.map(area => new Option(area.broken ? tr("{0}（読み込めません）", area.id) : area.name, area.id)));
    select.value = id ?? catalog.areas[0]?.id ?? "";
    if (select.selectedIndex < 0) select.value = "";
    edit(select.value === id ? keep : undefined);
  }
  select.onchange = () => edit();
  panel.querySelector("#town-refresh").onclick = () => run(() =>
    refresh(select.value, { id: townId.value, name: townName.value, shopIds: checkedIds() }));
  // An untouched computed selection is sent as null, so the town keeps following its area and bounds.
  function unchangedComputed() {
    if (!editing?.shopIdsComputed) return false;
    const now = checkedIds();
    return now.length === editing.shopIds.length && now.every(id => editing.shopIds.includes(id));
  }
  form.onsubmit = event => {
    event.preventDefault();
    run(async () => {
      try {
        const area = await api("/api/offline-towns", "PUT", {
          id: townId.value, name: townName.value, revision: editing?.revision ?? null,
          mapBase64: await readMap(townMap.files[0]),
          shopIds: unchangedComputed() ? null : checkedIds(),
        });
        await refresh(area.id);
        status.textContent = tr("街案内を公開しました。");
      } catch (error) {
        status.textContent = error.message;
      }
    });
  };
  await refresh();
  panel.hidden = false;
}
