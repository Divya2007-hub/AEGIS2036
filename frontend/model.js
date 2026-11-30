export const CASES = ['Best', 'Expected', 'Worst']
export const YEARS = [1, 5, 10]
export const CONTROLS = [
  ['budget', 'Budget allocation'],
  ['resources', 'Resource availability'],
  ['effectiveness', 'Mitigation effectiveness'],
]
export const DEFAULTS = { budget: 65, resources: 70, effectiveness: 55 }

export function project(risks, scenarioCase, controls) {
  const baseline = 4 * risks.reduce((sum, risk) => sum + risk.likelihood * risk.impact, 0) / risks.length
  const multiplier = { Best: 0.7, Expected: 1, Worst: 1.35 }[scenarioCase]
  const mitigation = 0.75 * controls.budget * controls.resources * controls.effectiveness / 1_000_000
  return YEARS.map(year => {
    const raw = baseline * multiplier * (1 + 0.025 * (year - 1))
    return { year, 'No action': Math.round(Math.min(100, raw)), 'With action': Math.round(Math.min(100, raw * (1 - mitigation))) }
  })
}

export function makeReport(run, controls) {
  const { Context: context, Risk: risk, Critic: critic, Revision: revision, Strategy: strategy } = run.outputs
  return [
    '# AEGIS 2036 | Decision intelligence report', '', 'Run: ' + run.id,
    'Generated: ' + run.created, 'Mode: ' + (run.mode === 'demo' ? 'Offline demo' : 'Live AI'),
    'Exploratory scenarios and illustrative ordinal ratings.', '', '## Decision', run.scenario,
    'Objective: ' + context.objective, 'Stakeholders: ' + context.stakeholders.join(', '),
    'Constraints: ' + context.constraints.join('; '), 'Assumptions: ' + context.assumptions.join('; '),
    '', '## Risks', ...risk.risks.map(r => '- ' + r.label + ' (' + r.category + '): likelihood ' + r.likelihood + ', impact ' + r.impact + '. ' + r.rationale),
    '', '## Domino effects', ...risk.links.map(link => '- ' + link.source + ' → ' + link.target + ': ' + link.mechanism),
    '', '## Critique and revision', ...critic.findings.map(f => '- ' + f.original + ' — ' + f.challenge + ' Evidence: ' + f.evidence_needed + ' Requested revision: ' + f.revision_request), ...revision.changes.map(change => '- ' + change),
    '', '## Revised futures', ...revision.futures.map(f => '- ' + f.case + ', year ' + f.year + ': ' + f.narrative),
    '', '## Control settings and illustrative index (0–100)', ...CONTROLS.map(([key, label]) => '- ' + label + ': ' + controls[key] + '%'),
    ...CASES.flatMap(name => project(risk.risks, name, controls).map(row => '- ' + name + ', year ' + row.year + ': no action ' + row['No action'] + ', with action ' + row['With action'])),
    '', '## Preventive actions', ...strategy.actions.map((a, i) => '- ' + a.priority + ' ' + a.title + ' [' + run.approvals[i] + ']. Owner: ' + a.owner + '. Trigger: ' + a.trigger + '. ' + a.rationale),
    '', '## Alternatives', ...strategy.alternatives.map(a => '- ' + a), '', '## Remaining uncertainty', ...strategy.uncertainties.map(u => '- ' + u), '',
  ].join('\n')
}
