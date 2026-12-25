import { useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Download, FileArchive, FileText, Paperclip } from 'lucide-react';
import axios from 'axios';
import { DataState, PageHeading, SubmissionStatus } from '../components/StaffUI';
import { sections, type Attachments } from '../form/sections';
import { formatDate, staffApi, useStaffData, type Submission } from '../utils/staff';

interface Detail extends Submission {
  fields: unknown;
  files: Attachments;
}

interface FileChange {
  id?: number;
  fieldName: string;
  fileName: string;
}

interface Changes {
  isFirstSubmission: boolean;
  fieldsChanged: { field: string; oldValue: unknown; newValue: unknown }[];
  filesAdded: FileChange[];
  filesRemoved: FileChange[];
}

// Older submissions may contain a JSON string or its indexed characters.
function parseAnswers(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && Object.keys(raw).every(key => /^\d+$/.test(key))) {
    raw = Object.values(raw).join('');
  }
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { return {}; }
  }
  return raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
}

// Read the same Finnish labels and choices as the customer form.
const questions = sections.flatMap(section => section.questions);
const labels: Record<string, string> = { ei_talousrakennusta: 'Ei erillistä talousrakennusta' };
const fileLabels: Record<string, string> = { general: 'Muut liitteet' };
const groups = sections.map(section => {
  const keys: string[] = section.id === 'talousrakennus' ? ['ei_talousrakennusta'] : [];
  for (const q of section.questions) {
    keys.push(q.key);
    labels[q.key] = q.label;
    if (q.choices?.muu) {
      keys.push(`${q.key}_muu`);
      labels[`${q.key}_muu`] = `${q.label} – tarkennus`;
    }
    if (q.skip) {
      keys.push(q.skip.key);
      labels[q.skip.key] = q.skip.label;
    }
    if (q.attachment) fileLabels[q.attachment.key] = q.attachment.label;
  }
  return { title: section.title, keys };
});

function answer(key: string, value: unknown) {
  const text = Array.isArray(value) ? value.join(', ') : typeof value === 'object' && value !== null
    ? JSON.stringify(value) : String(value ?? '');
  return questions.find(q => q.key === key)?.choices?.[text] || text.trim();
}

type DownloadFile = (path: string, name: string) => void;

function ChangeSummary({ id, download }: { id: number; download: DownloadFile }) {
  const { data, error, retry } = useStaffData<Changes>(`/submissions/${id}/changes`);
  if (!data) return <DataState error={error} retry={retry} />;
  if (data.isFirstSubmission) return <p>Tämä on asiakkaan ensimmäinen lähetys.</p>;
  if (!data.fieldsChanged.length && !data.filesAdded.length && !data.filesRemoved.length) {
    return <p>Ei muutoksia edelliseen versioon.</p>;
  }
  return (
    <dl className="answer-list">
      {data.fieldsChanged.map(({ field, oldValue, newValue }) => (
        <div key={field}>
          <dt>{labels[field] || field.replace(/_/g, ' ')}</dt>
          <dd className="change">
            <span>{answer(field, oldValue) || 'Ei vastausta'}</span><ArrowRight size={16} aria-label="Uusi arvo" />
            <strong>{answer(field, newValue) || 'Ei vastausta'}</strong>
          </dd>
        </div>
      ))}
      {data.filesAdded.map(file => (
        <div key={`add-${file.fieldName}-${file.fileName}`}>
          <dt>Lisätty · {fileLabels[file.fieldName] || file.fieldName}</dt>
          <dd>{file.id ? <button className="text-link" onClick={() => download(`files/${file.id}`, file.fileName)}>
            <Download size={16} />{file.fileName}</button> : file.fileName}</dd>
        </div>
      ))}
      {data.filesRemoved.map(file => (
        <div key={`remove-${file.fieldName}-${file.fileName}`}>
          <dt>Poistettu · {fileLabels[file.fieldName] || file.fieldName}</dt><dd>{file.fileName}</dd>
        </div>
      ))}
    </dl>
  );
}

function Delivery({ item }: { item: Detail }) {
  const { state } = useLocation();
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const fields = parseAnswers(item.fields);
  const otherKeys = Object.keys(fields).filter(key => !Object.hasOwnProperty.call(labels, key));
  const visible = [...groups, { title: 'Muut tiedot', keys: otherKeys }]
    .map(group => ({ ...group, keys: group.keys.filter(key => answer(key, fields[key])) }))
    .filter(group => group.keys.length);
  const attachments = Object.entries(item.files || {}).filter(([, list]) => list.length);
  const from = state?.from || '/submissions';

  async function download(path: string, name: string) {
    setDownloading(path);
    setError('');
    try {
      const response = await axios.get<Blob>(`${staffApi}/submissions/${item.id}/${path}`, { responseType: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(response.data);
      link.download = name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setError(`Tiedoston ${name} lataus epäonnistui. Yritä uudelleen.`);
    } finally {
      setDownloading('');
    }
  }

  return (
    <>
      <PageHeading title={item.customer_name} back={[from, from === '/dashboard' ? 'Työpöytä' : 'Vastaukset']}
        actions={<>
          <button className="button" disabled={!!downloading || !attachments.length}
            onClick={() => download('zip', `submission-${item.id}-files.zip`)}>
            <FileArchive size={17} />{downloading === 'zip' ? 'Ladataan…' : 'Liitteet ZIP'}
          </button>
          <button className="button primary" disabled={!!downloading}
            onClick={() => download('pdf', `submission-${item.id}.pdf`)}>
            <FileText size={17} />{downloading === 'pdf' ? 'Ladataan…' : 'Vie PDF:ksi'}
          </button>
        </>}>
        <p>{item.customer_email}</p>
      </PageHeading>
      <div className="shell content delivery-view">
        <div className="delivery-meta">
          <SubmissionStatus status={item.status} />
          {item.submitted_at && <span>{formatDate(item.submitted_at, true)}</span>}
          {item.version && <strong>Versio {item.version}</strong>}
        </div>
        {error && <p role="alert">{error}</p>}
        <section className="panel detail-box">
          <h2>Muutokset edelliseen versioon</h2>
          <ChangeSummary id={item.id} download={download} />
        </section>
        <section className="panel detail-box">
          <h2>Vastaukset</h2>
          {!visible.length && <p>Ei täytettyjä vastauksia.</p>}
          {visible.map(group => (
            <div className="answer-group" key={group.title}>
              <h3>{group.title}</h3>
              <dl className="answer-list">
                {group.keys.map(key => (
                  <div key={key}><dt>{labels[key] || key.replace(/_/g, ' ')}</dt><dd>{answer(key, fields[key])}</dd></div>
                ))}
              </dl>
            </div>
          ))}
        </section>
        <section className="panel detail-box">
          <h2>Liitteet</h2>
          {!attachments.length && <p>Ei liitteitä.</p>}
          <dl className="answer-list">
            {attachments.map(([key, files]) => (
              <div key={key}>
                <dt>{fileLabels[key] || key.replace(/_/g, ' ')}</dt>
                <dd className="file-links">{files.map(file => (
                  <button key={file.id} className="text-link" disabled={!!downloading}
                    onClick={() => download(`files/${file.id}`, file.name)}>
                    <Paperclip size={16} />{downloading === `files/${file.id}` ? 'Ladataan…' : file.name}
                  </button>
                ))}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

export default function SubmissionView() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const token = params.get('customer');
  const path = token ? `/customers/${encodeURIComponent(token)}/submissions` : `/submissions/${id}`;
  const { data, error, retry } = useStaffData<{ submission?: Detail; submissions?: Detail[] }>(path);
  const item = data?.submission || data?.submissions?.[0];
  if (!item) return (
    <div className="shell content">
      <DataState error={error} retry={retry} empty={data && 'Vastausta ei löytynyt.'} />
    </div>
  );
  return <Delivery key={item.id} item={item} />;
}
