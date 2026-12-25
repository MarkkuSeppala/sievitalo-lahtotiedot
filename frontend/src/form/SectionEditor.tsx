import { Check, Download, FilePlus2, Trash2, X } from 'lucide-react';
import { isComplete, type Question, type Section } from './sections';
import type { Draft } from './useDraft';

function Upload({ attachment, draft }: { attachment: NonNullable<Question['attachment']>; draft: Draft }) {
  const { key, label } = attachment;
  const files = draft.files[key] || [];
  const pending = draft.pending.filter(item => item.fieldName === key);
  return (
    <div className="attachment">
      {attachment.when && <p>{label}</p>}
      {files.map(file => (
        <div className="file-row" key={file.id}>
          <button onClick={() => draft.download(file)}><Download size={17} />{file.name}</button>
          <button aria-label={`Poista ${file.name}`} disabled={!!draft.busy} onClick={() => draft.remove(file)}>
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      {pending.map(item => (
        <div className="file-row" key={item.file.name}>
          <span>{item.file.name} · {draft.saveError ? 'Ei tallennettu' : 'Tallennetaan…'}</span>
          <button aria-label={`Peru ${item.file.name}`} disabled={!!draft.busy} onClick={() => draft.cancelUpload(item)}>
            <X size={18} />
          </button>
        </div>
      ))}
      <label className="upload">
        <FilePlus2 size={19} /> Lisää tiedostoja
        <input
          aria-label={`Lisää tiedostoja: ${label}`} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.dwg"
          onChange={event => {
            draft.upload(key, Array.from(event.target.files || []));
            event.target.value = '';
          }}
        />
      </label>
      <small>PDF, JPG, PNG, DOC, DOCX tai DWG · enintään 50 Mt / tiedosto</small>
    </div>
  );
}

function Answer({ question, draft }: { question: Question; draft: Draft }) {
  const { key, label, hint, choices, attachment, skip } = question;
  const { fields, files, change } = draft;
  const value = fields[key] || '';
  const skipped = skip && !!fields[skip.key];
  const attached = attachment && (files[attachment.key]?.length || draft.pending.some(item => item.fieldName === attachment.key));
  const complete = isComplete(question, fields, files);

  return (
    <fieldset className="question">
      <legend>{label}{complete && <Check size={18} aria-label="Täytetty" />}</legend>
      {hint && <p>{hint}</p>}
      {key === 'tonttikartta' && (
        <p>Jos karttaa ei saa kunnasta, tilaa se <a href="https://www.maanmittauslaitos.fi/kartat-ja-paikkatieto/kartat/osta-kartta" target="_blank" rel="noopener noreferrer">Maanmittauslaitoksen karttakaupasta</a>.</p>
      )}
      {!skipped && choices && (
        <div className="choices">
          {Object.entries(choices).map(([option, title]) => (
            <label key={option}>
              <input
                type="radio" name={key} value={option} checked={value === option}
                onChange={() => change(value === 'muu' ? { [key]: option, [`${key}_muu`]: '' } : { [key]: option })}
              />
              {title}
            </label>
          ))}
          {value === 'muu' && (
            <input type="text" placeholder="Tarkenna vastausta" aria-label={`${label}: muu`}
              value={fields[`${key}_muu`] || ''} onChange={event => change({ [`${key}_muu`]: event.target.value })} />
          )}
        </div>
      )}
      {!skipped && !choices && !attachment && (
        <input type="text" name={key} aria-label={label} value={value} onChange={event => change({ [key]: event.target.value })} />
      )}
      {attachment && !skipped && (!attachment.when || value === attachment.when || attached) && (
        <Upload attachment={attachment} draft={draft} />
      )}
      {skip && !attached && !value && (
        <label className="check-option">
          <input type="checkbox" checked={skipped} onChange={event => change({ [skip.key]: event.target.checked ? 'Kyllä' : '' })} />
          {skip.label}
        </label>
      )}
    </fieldset>
  );
}

export default function SectionEditor({ section, draft }: { section: Section; draft: Draft }) {
  const building = section.id === 'talousrakennus';
  const skipped = building && !!draft.fields.ei_talousrakennusta;
  function toggleBuilding() {
    const reset: Record<string, string> = {};
    if (!skipped) {
      for (const question of section.questions) {
        if (draft.fields[question.key]) reset[question.key] = '';
        if (question.skip && draft.fields[question.skip.key]) reset[question.skip.key] = '';
      }
      if (Object.keys(reset).length && !window.confirm('Poistetaanko talousrakennuksen tiedot luonnoksesta?')) return;
    }
    draft.change({ ...reset, ei_talousrakennusta: skipped ? '' : 'Kyllä' });
  }
  return (
    <>
      {building && (
        <div className="building-note">
          <p>Kirjaa erillisen tallin, pihasaunan tai muun talousrakennuksen tiedot asemapiirrosta varten. Hankit itse rakennusten väliset putket tai varaukset.</p>
          <label className="check-option">
            <input type="checkbox" checked={skipped} onChange={toggleBuilding} />
            Tontille ei tule erillistä talousrakennusta
          </label>
        </div>
      )}
      {!skipped && section.questions.map(question => <Answer key={question.key} question={question} draft={draft} />)}
    </>
  );
}
