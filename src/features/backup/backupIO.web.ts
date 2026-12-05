import { tNow } from '../../i18n';

export type SaveResult = { ok: true } | { ok: false; message: string };
export type PickResult =
  | { ok: true; contents: string; name: string }
  | { ok: false; cancelled?: boolean; message?: string };

export async function saveBackup(contents: string, fileName: string): Promise<SaveResult> {
  const blob = new Blob([contents], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { ok: true };
}

export async function pickBackup(): Promise<PickResult> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const finish = (result: PickResult) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(result);
    };

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ ok: false, cancelled: true });
        return;
      }
      file.text()
        .then((contents) => finish({ ok: true, contents, name: file.name }))
        .catch(() => finish({ ok: false, message: tNow('backup.readFailed') }));
    };

    window.addEventListener('focus', () => {
      setTimeout(() => finish({ ok: false, cancelled: true }), 600);
    }, { once: true });

    input.click();
  });
}
