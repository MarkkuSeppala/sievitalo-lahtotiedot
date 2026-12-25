import axios from 'axios';
import { useEffect, useState } from 'react';
import { appendPendingFilesToFormData, type PendingFormFile } from '../utils/formFiles';
import type { Fields, FormDataResponse, SavedFile } from './sections';

type Operation = 'save' | 'delete' | 'submit';

export function useDraft(token: string) {
  const url = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/form/${encodeURIComponent(token)}`;
  const [data, setData] = useState<FormDataResponse>();
  const [loadError, setLoadError] = useState('');
  const [edits, setEdits] = useState<Fields>({});
  const [pending, setPending] = useState<PendingFormFile[]>([]);
  const [busy, setBusy] = useState<Operation>();
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [mustRefresh, setMustRefresh] = useState(false);
  const dirty = Object.keys(edits).length > 0 || pending.length > 0;
  const defaults = {
    name1: data?.customer.name1 || '',
    name2: data?.customer.name2 || '',
  };
  const fields: Fields = { ...defaults, ...data?.submission.fields, ...edits };
  const files = data?.submission.files || {};

  useEffect(() => {
    const controller = new AbortController();
    axios.get<FormDataResponse>(url, { signal: controller.signal, timeout: 30000 })
      .then(response => setData(response.data))
      .catch(error => {
        if (!controller.signal.aborted) {
          setLoadError(error.response?.status === 404
            ? 'Linkki ei ole voimassa. Pyydä edustajaltasi uusi linkki.'
            : 'Tietoja ei voitu hakea. Tarkista verkkoyhteys ja yritä uudelleen.');
        }
      });
    return () => controller.abort();
  }, [url]);

  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy]);

  useEffect(() => {
    if (!data || !dirty || busy || saveError || mustRefresh) return;
    // Only send changed fields. Edits made during a request stay on top of
    // the refreshed draft and are sent in the next batch.
    const timer = window.setTimeout(async () => {
      setBusy('save');
      const batch = pending.slice(0, 20);
      const body = new FormData();
      body.append('draftId', String(data.submission.id));
      body.append('fields', JSON.stringify(edits));
      if (batch.length) appendPendingFilesToFormData(body, batch);
      try {
        await axios.post(`${url}/save`, body, { timeout: batch.length ? 300000 : 30000 });
        const response = await axios.get<FormDataResponse>(url, { timeout: 30000 });
        setData(response.data);
        setEdits(current => {
          const remaining = { ...current };
          for (const key of Object.keys(edits)) {
            if (current[key] === edits[key]) delete remaining[key];
          }
          return remaining;
        });
        setPending(current => current.filter(file => !batch.includes(file)));
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          setMustRefresh(true);
          setMessage('Tiedot on lähetetty toisessa ikkunassa. Kopioi tallentamattomat muutokset talteen ja päivitä sivu.');
        } else {
          setSaveError('Tallennusta ei voitu vahvistaa. Pidä sivu auki ja yritä uudelleen.');
        }
      } finally {
        setBusy(undefined);
      }
    }, pending.length ? 0 : 600);
    return () => window.clearTimeout(timer);
  }, [data, dirty, busy, saveError, edits, pending, mustRefresh, url]);

  function change(patch: Fields) {
    setSent(false);
    setEdits(previous => ({ ...previous, ...patch }));
  }

  function upload(key: string, selected: File[]) {
    const names = new Set([
      ...(files[key] || []).map(file => file.name),
      ...pending.filter(item => item.fieldName === key).map(item => item.file.name),
    ]);
    const additions: PendingFormFile[] = [];
    const rejected: string[] = [];
    for (const file of selected) {
      if (names.has(file.name)) rejected.push(`${file.name}: samanniminen tiedosto on jo lisätty.`);
      else if (file.size > 50 * 1024 * 1024) rejected.push(`${file.name}: enimmäiskoko on 50 Mt.`);
      else if (!/\.(pdf|jpe?g|png|docx?|dwg)$/i.test(file.name)) rejected.push(`${file.name}: tiedostomuotoa ei tueta.`);
      else {
        names.add(file.name);
        additions.push({ fieldName: key, file });
      }
    }
    setMessage(rejected.join(' '));
    if (additions.length) {
      setSent(false);
      setPending(previous => [...previous, ...additions]);
    }
  }

  function cancelUpload(item: PendingFormFile) {
    setPending(previous => previous.filter(file => file !== item));
    setSaveError('');
  }

  async function remove(file: SavedFile) {
    if (busy || !window.confirm(`Poistetaanko "${file.name}" luonnoksesta? Aiemmat lähetykset säilyvät.`)) return;
    setBusy('delete');
    setMessage('');
    try {
      await axios.delete(`${url}/file/${file.id}`);
      setSent(false);
      setData((await axios.get<FormDataResponse>(url)).data);
    } catch {
      setMessage('Poistoa ei voitu vahvistaa. Tarkista liitteet päivittämällä sivu tallennuksen jälkeen.');
    } finally {
      setBusy(undefined);
    }
  }

  async function download(file: SavedFile) {
    try {
      const response = await axios.get(`${url}/file/${file.id}`, { responseType: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(response.data);
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setMessage('Tiedoston lataaminen epäonnistui. Yritä uudelleen.');
    }
  }

  async function submit() {
    if (!data || busy || dirty || mustRefresh) return;
    setBusy('submit');
    setMessage('');
    const body = new FormData();
    body.append('draftId', String(data.submission.id));
    // Customer names may be prefilled but not stored in the first draft yet.
    const missing = Object.entries(defaults).filter(([key, value]) => value && !(key in data.submission.fields));
    body.append('fields', JSON.stringify(Object.fromEntries(missing)));
    try {
      await axios.post(`${url}/submit`, body, { timeout: 90000 });
      setSent(true);
      // A delivery creates a new draft, including new IDs for every attachment.
      setData((await axios.get<FormDataResponse>(url, { timeout: 30000 })).data);
    } catch {
      setMustRefresh(true);
      setMessage('Päivitä sivu ja tarkista viimeisin lähetys ennen kuin jatkat.');
    } finally {
      setBusy(undefined);
    }
  }

  return {
    data, loadError, fields, files, change, busy, dirty, pending, upload, cancelUpload, remove, download,
    submit, sent, saveError, retry: () => setSaveError(''), message, dismiss: () => setMessage(''), mustRefresh,
  };
}

export type Draft = ReturnType<typeof useDraft>;
