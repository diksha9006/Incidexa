// These tests check the Mongoose validation rules WITHOUT needing a database.
const Incident = require('../../models/Incident');
const Service = require('../../models/Service');
const Postmortem = require('../../models/Postmortem');

const messagesOf = (error) => Object.values(error.errors).map((e) => e.message);

describe('Incident model validation', () => {
  test('accepts a valid incident', () => {
    const incident = new Incident({ title: 'Database down', severity: 'High' });
    expect(incident.validateSync()).toBeUndefined();
    expect(incident.status).toBe('Open'); // default
  });

  test('requires title and severity', () => {
    const error = new Incident({}).validateSync();
    expect(messagesOf(error)).toEqual(expect.arrayContaining(['Title is required', 'Severity is required']));
  });

  test('rejects an invalid severity', () => {
    const error = new Incident({ title: 'Test incident', severity: 'Urgent' }).validateSync();
    expect(error.errors.severity).toBeDefined();
  });

  test('rejects an invalid status', () => {
    const error = new Incident({ title: 'Test incident', severity: 'Low', status: 'Closed' }).validateSync();
    expect(error.errors.status).toBeDefined();
  });

  test('rejects a title that is too short or too long', () => {
    expect(new Incident({ title: 'ab', severity: 'Low' }).validateSync().errors.title).toBeDefined();
    expect(new Incident({ title: 'x'.repeat(121), severity: 'Low' }).validateSync().errors.title).toBeDefined();
  });

  test('requires a message on timeline entries', () => {
    const error = new Incident({ title: 'Test incident', severity: 'Low', timeline: [{ status: 'Open' }] }).validateSync();
    expect(error.errors['timeline.0.message']).toBeDefined();
  });
});

describe('Service model validation', () => {
  test('accepts a valid service and defaults to Operational', () => {
    const service = new Service({ name: 'Payments API' });
    expect(service.validateSync()).toBeUndefined();
    expect(service.healthStatus).toBe('Operational');
  });

  test('requires a name', () => {
    expect(new Service({}).validateSync().errors.name).toBeDefined();
  });

  test('rejects an invalid health status', () => {
    expect(new Service({ name: 'API', healthStatus: 'Broken' }).validateSync().errors.healthStatus).toBeDefined();
  });
});

describe('Postmortem model validation', () => {
  const validId = '64b7f0c2a1b2c3d4e5f60718';

  test('requires incident, summary and root cause', () => {
    const error = new Postmortem({}).validateSync();
    expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['incident', 'summary', 'rootCause']));
  });

  test('accepts corrective and preventive actions', () => {
    const postmortem = new Postmortem({
      incident: validId,
      summary: 'Short summary',
      rootCause: 'Bad config',
      actionItems: [
        { description: 'Fix the config', type: 'Corrective' },
        { description: 'Add a config check', type: 'Preventive' },
      ],
    });
    expect(postmortem.validateSync()).toBeUndefined();
  });

  test('rejects an unknown action type', () => {
    const postmortem = new Postmortem({
      incident: validId,
      summary: 'Short summary',
      rootCause: 'Bad config',
      actionItems: [{ description: 'Do something', type: 'Random' }],
    });
    expect(postmortem.validateSync().errors['actionItems.0.type']).toBeDefined();
  });
});

describe('Postmortem workflow fields', () => {
  const Postmortem = require('../../models/Postmortem');
  const mongoose = require('mongoose');
  const base = { incident: new mongoose.Types.ObjectId(), summary: 'S', rootCause: 'R' };

  test('status defaults to Draft and accepts the workflow values', () => {
    expect(new Postmortem(base).status).toBe('Draft');
    expect(new Postmortem({ ...base, status: 'Published' }).validateSync()).toBeUndefined();
  });

  test('rejects an unknown status', () => {
    expect(new Postmortem({ ...base, status: 'Archived' }).validateSync().errors.status).toBeDefined();
  });

  test('stores contributing factors, lessons learned and action due dates', () => {
    const pm = new Postmortem({
      ...base,
      contributingFactors: 'No alert on disk usage',
      lessonsLearned: 'Alert on trends',
      actionItems: [{ description: 'Add disk alert', type: 'Preventive', dueDate: '2026-12-31' }],
    });
    expect(pm.validateSync()).toBeUndefined();
    expect(pm.actionItems[0].dueDate).toBeInstanceOf(Date);
  });

  test('records are not demo data unless the seed script says so', () => {
    expect(new Postmortem(base).isDemo).toBe(false);
  });
});
