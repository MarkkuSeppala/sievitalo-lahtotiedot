import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Check, ChevronRight, CircleHelp, Cloud, CloudAlert, CloudUpload, Send, X } from 'lucide-react';
import SectionEditor from '../form/SectionEditor';
import { changedSections, sectionProgress, sections, type Section } from '../form/sections';
import { useDraft, type Draft } from '../form/useDraft';
import '@fontsource-variable/inter';
import '../form/form.css';

type Panel = Section | 'help' | 'profile' | 'submit';

function Dialog({ title, children, footer, onClose }: {
  title: string; children: ReactNode; footer: ReactNode; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="panel-title" onCancel={event => { event.preventDefault(); onClose(); }}>
      <div className="panel-head">
        <h2 id="panel-title">{title}</h2>
        <button onClick={onClose} aria-label="Sulje"><X /></button>
      </div>
      <div className="panel-body">{children}</div>
      <div className="panel-footer">{footer}</div>
    </dialog>
  );
}

function SaveState({ draft }: { draft: Draft }) {
  const failed = draft.saveError || draft.mustRefresh;
  const saving = draft.dirty || draft.busy;
  const Icon = failed ? CloudAlert : saving ? CloudUpload : Cloud;
  return (
    <span role="status" className={`save-state${failed ? ' failed' : ''}`}>
      <Icon size={20} />
      {failed ? 'Tarkista tallennus' : draft.busy === 'submit' ? 'Lähetetään…' : saving ? 'Tallennetaan…' : 'Luonnos tallennettu'}
    </span>
  );
}

function Notices({ draft }: { draft: Draft }) {
  if (!draft.saveError && !draft.message) return null;
  return (
    <div role="alert" className="feedback">
      <span>{draft.saveError || draft.message}</span>
      {draft.mustRefresh ? <button onClick={() => location.reload()}>Päivitä sivu</button>
        : draft.saveError ? <button onClick={draft.retry}>Yritä uudelleen</button>
        : <button aria-label="Sulje ilmoitus" onClick={draft.dismiss}><X size={18} /></button>}
    </div>
  );
}

function OtherDetails() {
  return (
    <div className="prose">
      <p>Lähetä edustajallesi sähköpostitse itse hankkimiesi tulisijojen, hormien, kylpy- ja poreammeiden sekä liesituulettimen tiedot ja lasiterassien mitat ennen suunnittelun alkua. Lasiterassien piirtämisestä veloitetaan tuntihinnan mukaan.</p>
      <p>Syötä julkisivujen värit ja värikoodit suunnitteluvaiheessa Raksan materiaalivalikkoon. Saat tunnukset myöhemmin.</p>
    </div>
  );
}

function CustomerForm({ token }: { token: string }) {
  const draft = useDraft(token);
  const [unfinished, setUnfinished] = useState(false);
  const [panel, setPanel] = useState<Panel>();
  if (!draft.data) {
    return (
      <main className="planning loading" role="status">
        <img src="/sievitalo-tunnus.png" alt="Sievitalo" />
        <p>{draft.loadError || 'Haetaan lähtötietoja…'}</p>
        {draft.loadError && <button className="primary" onClick={() => location.reload()}>Yritä uudelleen</button>}
      </main>
    );
  }

  const { customer, lastDelivery } = draft.data;
  const name = customer.name1 || customer.name || customer.email;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const progress = sections.map(section => ({ section, ...sectionProgress(section, draft.fields, draft.files) }));
  const count = progress.reduce((sum, item) => sum + item.count, 0);
  const total = progress.reduce((sum, item) => sum + item.total, 0);
  const visible = progress.filter(item => !unfinished || !item.complete);
  const changed = lastDelivery ? changedSections(lastDelivery.changedFields) : [];
  const hasUpdates = lastDelivery ? lastDelivery.changedFields.length > 0
    : progress.some(item => item.started) || Object.values(draft.files).some(list => list.length);
  const canSubmit = hasUpdates && !draft.dirty && !draft.busy && !draft.mustRefresh;
  const editing = typeof panel === 'object';
  const close = () => { if (draft.busy !== 'submit') setPanel(undefined); };

  return (
    <div className="planning">
      <header className="planning-header">
        <div className="wrap">
          <img src="/sievitalo-tunnus.png" alt="Sievitalo" />
          <SaveState draft={draft} />
          <button className="help" onClick={() => setPanel('help')}><CircleHelp size={19} /> Ohjeet</button>
          <button className="avatar" onClick={() => setPanel('profile')} aria-label={`Asiakastiedot: ${name}`}>{initials}</button>
        </div>
      </header>
      <main>
        <div className="intro">
          <div className="wrap">
            <div className="intro-copy">
              <h1>Suunnittelun lähtötiedot</h1>
              <p>Täydennä kotisi tiedot omaan tahtiisi.<br />Muutokset tallentuvat automaattisesti.</p>
              <div className="completion">
                <div><span>{count} / {total} tietoa täytetty</span><span>{Math.round(count / total * 100)} %</span></div>
                <progress value={count} max={total} aria-label="Täytetyt lähtötiedot" />
              </div>
            </div>
            <img src="/talo.png" alt="" />
          </div>
        </div>
        <div className="wrap overview">
          {!panel && <Notices draft={draft} />}
          <div className="section-nav">
            <h2>Tieto-osiot</h2>
            <div className="filters" role="group" aria-label="Näytettävät osiot">
              <button aria-pressed={!unfinished} onClick={() => setUnfinished(false)}>Kaikki</button>
              <button aria-pressed={unfinished} onClick={() => setUnfinished(true)}>Keskeneräiset</button>
            </div>
          </div>
          <div className="section-list">
            {visible.map(({ section, count, total, started, complete }) => (
              <button className="section-card" key={section.id} onClick={() => setPanel(section)} disabled={draft.mustRefresh}>
                <span className="section-icon"><section.icon size={29} strokeWidth={1.45} /></span>
                <span>
                  <strong>{section.title}</strong>
                  <span className="section-info">
                    <span className={`status ${complete ? 'done' : started ? 'started' : ''}`}>
                      {complete ? <><Check size={14} />Valmis</> : started ? 'Kesken' : 'Ei aloitettu'}
                    </span>
                    <span>{count} / {total} täytetty</span>
                  </span>
                </span>
                <ChevronRight className="arrow" size={20} />
              </button>
            ))}
          </div>
          {!visible.length && <p className="all-done" role="status">Kaikki osiot on täytetty.</p>}
          <details className="other">
            <summary><CircleHelp size={18} /> Mitä muuta tarvitaan ennen suunnittelua?</summary>
            <OtherDetails />
          </details>
          <section className="delivery" aria-label="Tietojen lähettäminen">
            <div aria-live="polite">
              <h3>{draft.sent ? 'Tiedot lähetetty' : lastDelivery && !hasUpdates ? 'Ei lähettämättömiä muutoksia' : 'Lähetä tiedot edustajalle'}</h3>
              {lastDelivery && <p>Viimeisin lähetys {new Date(lastDelivery.submittedAt).toLocaleString('fi-FI', { dateStyle: 'short', timeStyle: 'short' })}</p>}
              {changed.length > 0 && <p>Lähettämättä: {changed.map(section => section.title).join(', ')}.</p>}
              <p>{lastDelivery ? 'Voit täydentää tietoja samalla linkillä.' : 'Voit lähettää tiedot jo nyt ja täydentää niitä myöhemmin samalla linkillä.'}</p>
            </div>
            <button className="primary" disabled={!canSubmit} onClick={() => setPanel('submit')}>
              <Send size={17} /> {lastDelivery ? 'Lähetä muutokset' : 'Lähetä tiedot'}
            </button>
          </section>
        </div>
      </main>
      {panel && (
        <Dialog
          title={editing ? panel.title : panel === 'help' ? 'Ohjeet' : panel === 'profile' ? 'Asiakastiedot' : 'Lähetetäänkö tiedot?'}
          onClose={close}
          footer={<>
            {editing && <Notices draft={draft} />}
            <div className="panel-actions">
              {editing && <SaveState draft={draft} />}
              {panel === 'submit' ? <>
                <button disabled={!!draft.busy} onClick={close}>Peruuta</button>
                <button className="primary" disabled={!canSubmit} onClick={async () => { await draft.submit(); setPanel(undefined); }}>
                  {draft.busy ? 'Lähetetään…' : 'Lähetä edustajalle'}
                </button>
              </> : <button className="primary" onClick={close}>{editing ? 'Palaa osioihin' : 'Sulje'}</button>}
            </div>
          </>}
        >
          {editing && <SectionEditor section={panel} draft={draft} />}
          {panel === 'profile' && <div className="prose"><h3>{customer.name}</h3><p>{customer.email}</p><p>Jos yhteystietosi muuttuvat, ota yhteyttä edustajaasi.</p></div>}
          {panel === 'help' && <div className="prose">
            <h3>Jatka omassa tahdissasi</h3>
            <p>Avaa haluamasi osio ja lisää tiedot, jotka sinulla on jo. Odota, että näet tekstin ”Luonnos tallennettu” ennen sivun sulkemista. Pääset jatkamaan myös toisella laitteella samalla henkilökohtaisella linkillä. Pidä linkki tallessa ja vain omassa käytössäsi.</p>
            <h3>Miten tiedot menevät edustajalle?</h3>
            <p>Automaattinen tallennus säilyttää luonnoksen. Lähetä tiedot erikseen osioiden alta. Jokainen lähetys sisältää myös aiemmin täyttämäsi tiedot ja liitteet, jotka ovat mukana luonnoksessa. Voit lähettää uuden version myöhemmin.</p>
            <h3>Mitä muuta tarvitaan?</h3>
            <OtherDetails />
          </div>}
          {panel === 'submit' && <div className="prose">
            <p>Edustajasi saa kaikki tähän mennessä täyttämäsi tiedot ja liitteet. Voit jatkaa myöhemmin samalla linkillä.</p>
            <h3>{lastDelivery ? 'Muuttuneet osiot' : 'Täytetyt ja aloitetut osiot'}</h3>
            {progress.filter(item => lastDelivery ? changed.includes(item.section) : item.complete || item.started).map(item => (
              <p className="review-row" key={item.section.id}>{item.section.title}<span>{item.count} / {item.total}</span></p>
            ))}
          </div>}
        </Dialog>
      )}
    </div>
  );
}

export default function FormView() {
  const { token = '' } = useParams();
  return <CustomerForm key={token} token={token} />;
}
