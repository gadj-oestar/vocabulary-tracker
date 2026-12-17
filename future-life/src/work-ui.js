// Menus du travail : offres, formations, journées, missions et entreprise.
import * as S from './sim.js';
import * as J from './jobs.js';
import { JOBS, COURSES, COURSE_MINUTES, BUSINESSES, MARKETING, MAX_STAFF, COMPANY_FLOAT } from './careers-data.js';

export function createWork(game) {
  const { ui, world } = game;
  const state = () => game.state;
  const placeName = id => world.places[id].name;
  const guide = id => () => { game.target = { id, ...world.places[id] }; ui.close(); ui.toast(`Itinéraire : ${placeName(id)}.`); };
  const commit = () => game.save();

  // --- Offres et candidatures ---
  function offers(extra = [], only) {
    const s = state();
    const job = s.job && JOBS[s.job.id];
    ui.menu('Offres d’emploi', [
      job ? `Poste actuel : ${job.levels[s.job.level].title} (${job.employer}).` : 'Vous n’avez pas d’emploi.',
      ...Object.entries(JOBS).filter(([, j]) => !only || j.place === only).map(([id, j]) => ({
        label: j.name,
        sub: s.job?.id === id ? 'Votre métier actuel' : J.hasCourse(s, j.course) ? j.employer : `Diplôme requis : ${COURSES[j.course].name}`,
        price: `dès ${j.levels[0].pay} cr`,
        onClick: () => detail(id, extra),
      })),
      { label: '🎓 Formations', onClick: () => courses(extra) },
      ...extra,
    ]);
  }

  function detail(id, extra = []) {
    const s = state();
    const j = JOBS[id];
    const current = s.job?.id === id;
    const past = current ? s.job : s.careers[id];
    const ready = J.hasCourse(s, j.course);
    ui.menu(j.name, [
      `${j.employer} · ${placeName(j.place)}. Prise de poste de ${S.timeLabel(j.start)} à ${S.timeLabel(j.lastArrival)}, ${j.hours} h.`,
      j.levels.map((l, i) => `${past?.level === i ? '▶ ' : ''}${l.title} ${l.pay} cr`).join(' → '),
      j.mission === 'rides' && 'Sur le terrain : trois clients à transporter avec votre voiture.',
      j.mission === 'patrol' && 'Sur le terrain : trois interventions à travers la ville.',
      current && `Bonnes journées avant la prochaine promotion : ${s.job.good} / 3.`,
      !ready && `Il faut le ${COURSES[j.course].name}.`,
      !current && {
        label: 'Postuler et passer l’entretien', primary: ready, disabled: !ready,
        sub: s.job && `Vous quitterez votre poste (l’ancienneté est conservée).`,
        onClick: () => interview(id),
      },
      current && { label: 'Démissionner', onClick: () => { J.quit(s); game.mission = null; commit(); ui.close(); ui.toast('Vous avez démissionné.'); } },
      { label: 'Guider (GPS)', onClick: guide(j.place) },
      { label: '← Offres', onClick: () => offers(extra) },
    ]);
  }

  function interview(id) {
    const j = JOBS[id];
    let score = 0;
    const ask = i => {
      if (i === j.interview.length) {
        ui.close();
        if (score < 2) return ui.toast('Entretien raté. Retentez votre chance quand vous voulez.');
        J.hire(state(), id);
        game.mission = null;
        S.message(state(), j.employer, `Bienvenue ! Présentez-vous (${placeName(j.place)}) entre ${S.timeLabel(j.start)} et ${S.timeLabel(j.lastArrival)}.`);
        commit();
        return ui.toast(`Embauché : ${j.levels[state().job.level].title} !`);
      }
      const { q, good, others } = j.interview[i];
      const options = [good, ...others].sort(() => Math.random() - 0.5);
      ui.menu(`Entretien ${i + 1}/${j.interview.length}`, [q, ...options.map(label => ({ label, onClick: () => { if (label === good) score++; ask(i + 1); } }))]);
    };
    ask(0);
  }

  function courses(extra = []) {
    const s = state();
    ui.menu('Formations en ligne', [
      `Depuis chez vous, une séance de ${COURSE_MINUTES / 60} h par jour.`,
      ...Object.entries(COURSES).map(([id, c]) => {
        const done = J.hasCourse(s, id);
        return {
          label: c.name,
          sub: done ? 'Obtenu ✔' : `Séances : ${s.courses[id] || 0} / ${c.sessions}`,
          price: done ? '' : `${c.price} cr`,
          disabled: done,
          onClick: () => {
            if (!game.atHome()) return ui.toast('Installez-vous chez vous pour suivre le cours.');
            const refusal = J.study(s, id);
            if (refusal) return ui.toast(refusal);
            commit();
            ui.toast(J.hasCourse(s, id) ? `Diplôme obtenu : ${c.name} !` : 'Séance terminée.');
            courses(extra);
          },
        };
      }),
      { label: '← Offres', onClick: () => offers(extra) },
    ]);
  }

  // --- Sur place ---
  function atWork(spot) {
    const s = state();
    const job = s.job && JOBS[s.job.id];
    if (!S.isOpen(spot.place, s.minute)) return ui.toast('C’est fermé à cette heure-ci.');
    if (!job || job.place !== spot.place) return offers([], spot.place);
    if (game.mission) return ui.toast('Votre service est en cours.');
    const status = J.workStatus(s);
    if (!status.ok) return ui.toast(status.why);
    if (job.mission) {
      game.mission = { job: s.job.id, steps: J.makeMission(job.mission, game.position()), index: 0, right: 0, total: 3, time: 0, started: s.day * 1440 + s.minute };
      return ui.toast(job.mission === 'rides' ? 'Service commencé : rejoignez votre premier client en voiture.' : 'Patrouille commencée : suivez le repère.');
    }
    tasks(J.makeTasks(s.job.id), right => endShift(right / 5, `${right}/5 ${job.unit}`, job.hours * 60, spot));
  }

  function tasks(list, done) {
    let i = 0, right = 0;
    const next = () => {
      if (i === list.length) { ui.close(); return done(right); }
      const { q, options, answer } = list[i];
      ui.menu(`Tâche ${i + 1}/${list.length}`, [q, ...options.map(label => ({ label, onClick: () => { if (label === answer) right++; i++; next(); } }))]);
    };
    next();
  }

  function endShift(performance, summary, minutes, spot) {
    game.startActivity({
      label: `Journée de travail (${summary})`, minutes: Math.max(30, minutes), pose: spot ? 'sit' : 'idle', spot,
      effects: { energie: -22, bonheur: -6, social: 14 },
      done: () => {
        if (!state().job) return;
        const { salary, promoted } = J.finishShift(state(), performance);
        ui.toast(`Salaire reçu : ${salary} cr.`);
        if (promoted) ui.toast(`Promotion ! Vous êtes maintenant ${promoted}.`);
        commit();
      },
    });
  }

  // --- Missions ---
  function advanceMission(success) {
    const m = game.mission;
    if (success) m.right++;
    m.index++;
    m.time = 0;
    m.waiting = false;
    if (m.index < m.steps.length) return;
    const job = JOBS[m.job];
    const spent = state().day * 1440 + state().minute - m.started;
    game.mission = null;
    endShift(m.right / m.total, `${m.right}/${m.total} ${job.unit}`, job.hours * 60 - spent);
  }

  // Appelé quand le joueur atteint le repère.
  function arrive() {
    const m = game.mission;
    const step = m.steps[m.index];
    if (step.task) {
      const { q, options, answer } = step.task;
      return ui.menu(step.label, [q, ...options.map(label => ({
        label,
        onClick: () => { ui.close(); ui.toast(label === answer ? 'Intervention réussie.' : 'La situation s’est envenimée.'); advanceMission(label === answer); },
      }))]);
    }
    if (!step.scored) { ui.toast('Client à bord.'); return advanceMission(false); }
    const onTime = m.time <= step.limit;
    ui.toast(onTime ? 'Client arrivé à l’heure.' : 'Client arrivé en retard.');
    advanceMission(onTime);
  }

  function missionText() {
    const m = game.mission;
    if (!m) return '';
    const step = m.steps[m.index];
    const left = step.scored ? ` · ${Math.ceil(step.limit - m.time)} s` : '';
    return `${step.label}${left}`;
  }

  // --- Entreprise ---
  function company(extra = []) {
    const s = state();
    const c = s.company;
    if (!c) return founding(extra);
    const kind = BUSINESSES[c.type];
    const plan = J.forecast(c, false);
    const act = change => () => { change(); commit(); company(extra); };
    ui.menu(c.name, [
      `${kind.name} · Trésorerie ${c.cash} cr · Réputation ${c.reputation}/100`,
      c.last ? `Jour ${c.last.day} : ${c.last.served}/${c.last.customers} clients servis, ${c.last.revenue} cr encaissés, résultat ${c.last.profit} cr.` : 'Le premier bilan arrive à minuit.',
      `Prévision sans vous : ${plan.served}/${plan.customers} clients, résultat ${plan.profit} cr par jour.`,
      { label: 'Recruter', sub: `${c.staff}/${MAX_STAFF} employés · ${kind.wage} cr par jour chacun`, price: '+1', disabled: c.staff >= MAX_STAFF, onClick: act(() => J.setStaff(s, 1)) },
      { label: 'Licencier', price: '−1', disabled: c.staff === 0, onClick: act(() => J.setStaff(s, -1)) },
      ...Object.entries(kind.unit).map(([id, price]) => ({ label: `Tarif ${id}`, sub: `${price} cr par client`, price: c.price === id ? '✔' : '', onClick: act(() => J.setPrice(s, id)) })),
      ...MARKETING.map(n => ({ label: n ? `Publicité ${n} cr/jour` : 'Aucune publicité', price: c.marketing === n ? '✔' : '', onClick: act(() => J.setMarketing(s, n)) })),
      { label: 'Apporter 500 cr', disabled: s.bank < 500, onClick: act(() => J.invest(s, 500)) },
      { label: 'Me verser les bénéfices', sub: `Garde ${COMPANY_FLOAT} cr de trésorerie`, price: `${Math.max(0, c.cash - COMPANY_FLOAT)} cr`, disabled: c.cash <= COMPANY_FLOAT, onClick: act(() => J.takeProfit(s, c.cash - COMPANY_FLOAT)) },
      {
        label: 'Fermer l’entreprise',
        onClick: () => ui.menu('Fermer l’entreprise ?', [
          `${c.name} sera définitivement fermée. La trésorerie positive vous revient.`,
          { label: 'Oui, fermer', onClick: () => { J.closeCompany(s); commit(); ui.close(); } },
          { label: 'Non, revenir', primary: true, onClick: () => company(extra) },
        ]),
      },
      ...extra,
    ]);
  }

  function founding(extra) {
    const s = state();
    const input = document.createElement('input');
    input.placeholder = 'Nom de votre entreprise';
    input.maxLength = 30;
    input.setAttribute('aria-label', 'Nom de votre entreprise');
    ui.menu('Créer mon entreprise', [
      `Compte : ${s.bank} cr. Le prix comprend ${COMPANY_FLOAT} cr de trésorerie de départ.`,
      input,
      ...Object.entries(BUSINESSES).map(([id, kind]) => ({
        label: kind.name,
        sub: `Loyer ${kind.rent} cr et salaire ${kind.wage} cr par jour`,
        price: `${kind.price} cr`,
        disabled: s.bank < kind.price,
        onClick: () => {
          const refusal = J.foundCompany(s, id, input.value);
          if (refusal) return ui.toast(refusal);
          commit();
          ui.toast(`${s.company.name} est née !`);
          company(extra);
        },
      })),
      ...extra,
    ]);
  }

  // Bureau à l'incubateur : travailler pour soi.
  function headquarters(spot) {
    if (!state().company) return founding([]);
    const refusal = J.manageDay(state());
    company([{
      label: 'Diriger la journée (6 h)', primary: !refusal, disabled: !!refusal,
      sub: refusal || 'Vous comptez comme un employé de plus et la réputation monte.',
      onClick: () => {
        ui.close();
        game.startActivity({
          label: 'Vous dirigez votre entreprise', minutes: 360, pose: 'sit', spot,
          effects: { energie: -20, bonheur: 6, social: 14 },
          done: () => { J.finishManaging(state()); commit(); ui.toast('Bonne journée : le bilan tombera à minuit.'); },
        });
      },
    }]);
  }

  return { offers, atWork, arrive, missionText, company, headquarters };
}
