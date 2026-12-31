import { expect } from 'chai'
import { DISPLAYED_TEXT_FIELD, NOTICE_FIELDS, WHAT_CHANGED_FIELD } from '@/utils/consentNoticeFields'
import {
  axisTicks, browserUtcOffset, chartDays, chartSeries, chartSummary, dayKey, emptyNoticeForm, formatDateTime,
  formatDuration, groupNotices, hostOf, lastDays, noticeCompany, noticeProblems, percent, periodProblem, requestFilterQuery, requestStatus,
  requestStatusNote, shortId, toNoticeBody,
  toNoticeForm, versionStatus
} from '@/utils/consentFormat'

const IST = '+05:30'

const content = {
  language: 'en',
  company: { name: 'EventCo Pvt Ltd', domain: 'eventco.example', contact: 'privacy@eventco.example' },
  purpose: 'To check your identity',
  dataItems: ['Name', 'Date of birth'],
  sharedWith: ['Hypersign'],
  keptUntil: '30 days after the event',
  rights: { withdraw: 'Write to us', complain: 'Data Protection Board of India' },
  agreeStatement: 'I agree',
  displayedText: 'Line one\n\nLine two\n'
}

describe('consentFormat dates', () => {
  it('puts a time on the day it has at the offset', () => {
    expect(dayKey('2026-12-15T20:00:00Z', '+00:00')).to.equal('2026-12-15')
    expect(dayKey('2026-12-15T20:00:00Z', IST)).to.equal('2026-12-16')
    expect(dayKey('2026-12-15T02:00:00Z', '-05:00')).to.equal('2026-12-14')
  })

  it('formats times at the offset, and missing ones as a dash', () => {
    expect(formatDateTime('2026-12-15T10:42:09Z', IST)).to.equal('15 Dec 2026, 16:12')
    expect(formatDateTime('2026-12-15T10:42:09Z', '+00:00', { seconds: true })).to.equal('15 Dec 2026, 10:42:09')
    expect(formatDateTime(null, IST)).to.equal('-')
  })

  it('writes the browser offset the way the API takes it', () => {
    expect(browserUtcOffset({ getTimezoneOffset: () => -330 })).to.equal('+05:30')
    expect(browserUtcOffset({ getTimezoneOffset: () => 210 })).to.equal('-03:30')
    expect(browserUtcOffset({ getTimezoneOffset: () => 0 })).to.equal('+00:00')
  })

  it('counts today as one of the last days', () => {
    expect(lastDays(30, '+00:00', new Date('2026-12-30T12:00:00Z'))).to.deep.equal({ from: '2026-12-01', to: '2026-12-30' })
  })

  it('refuses the periods the API refuses', () => {
    expect(periodProblem({ from: '2026-12-01', to: '2026-12-01' })).to.equal('')
    expect(periodProblem({ from: '2026-01-01', to: '2027-01-01' })).to.equal('')
    expect(periodProblem({ from: '2026-01-01', to: '2027-01-02' })).to.contain('at most 366')
    expect(periodProblem({ from: '2026-12-02', to: '2026-12-01' })).to.contain('start date')
    expect(periodProblem({ from: '', to: '2026-12-01' })).to.contain('both')
  })

  it('says how long a window is, or nothing when an end is missing', () => {
    expect(formatDuration('2026-12-15T10:42:10Z', '2026-12-15T10:42:58Z')).to.equal('48 seconds')
    expect(formatDuration('2026-12-15T10:42:10Z', '2026-12-15T10:43:11Z')).to.equal('1 minute 1 second')
    expect(formatDuration('2026-12-15T10:42:10Z', null)).to.equal('')
  })
})

describe('consentFormat numbers', () => {
  it('never rounds to a full 0% or 100% that is not one', () => {
    expect(percent(1091, 1248)).to.equal('87.4%')
    expect(percent(9999, 10000)).to.equal('99.9%')
    expect(percent(1, 100000)).to.equal('0.1%')
    expect(percent(5, 5)).to.equal('100%')
    expect(percent(0, 0)).to.equal('-')
  })

  it('shortens long IDs only', () => {
    expect(shortId('rec_1234567890abcdef')).to.equal('rec_123456…cdef')
    expect(shortId('rec_12')).to.equal('rec_12')
  })
})

describe('consentFormat notices', () => {
  it('groups versions by notice, active and newest first', () => {
    const version = (noticeId, number, publishedAt, extra = {}) =>
      ({ noticeId, version: number, purpose: noticeId, publishedAt, consents: 2, archivedAt: null, ...extra })
    const groups = groupNotices([
      version('old', 1, '2026-01-01T00:00:00Z'),
      version('gone', 1, '2026-12-01T00:00:00Z', { archivedAt: '2026-12-02T00:00:00Z' }),
      version('new', 1, '2026-02-01T00:00:00Z'),
      version('new', 2, '2026-03-01T00:00:00Z')
    ])
    expect(groups.map(group => group.noticeId)).to.deep.equal(['new', 'old', 'gone'])
    expect(groups[0]).to.include({ latestVersion: 2, consents: 4, archived: false })
    expect(groups[0].versions).to.deep.equal([2, 1])
  })

  it('calls a version archived before in use', () => {
    expect(versionStatus({ archivedAt: '2026-12-02', inUse: false }).label).to.equal('Archived')
    expect(versionStatus({ archivedAt: null, inUse: true }).label).to.equal('In use')
    expect(versionStatus({ archivedAt: null, inUse: false }).label).to.equal('Replaced')
  })

  it('returns unchanged content from the form, with the shown text exactly as typed', () => {
    expect(toNoticeBody(toNoticeForm(content))).to.deep.equal(content)
  })

  it('sends a note only when there is one', () => {
    expect(toNoticeBody({ ...toNoticeForm(content), whatChanged: ' Added name ' }).whatChanged).to.equal('Added name')
  })

  it('takes the host from a saved website', () => {
    expect(hostOf('https://eventco.example/about')).to.equal('eventco.example')
    expect(hostOf('eventco.example')).to.equal('eventco.example')
    expect(hostOf('http://localhost:3000')).to.equal('localhost:3000')
    expect(hostOf('not a site')).to.equal('')
    expect(hostOf(undefined)).to.equal('')
  })

  it('starts a notice with the organisation name and the app website, then the last notice', () => {
    const app = { appName: 'My test app', domain: 'https://app.example' }
    const organisation = { companyName: 'Org Ltd', domain: 'https://org.example', customerEmail: 'me@org.example' }
    const lastCompany = { name: 'Last Ltd', domain: 'last.example', contact: 'privacy@last.example' }
    expect(noticeCompany({ organisation, app, lastCompany })).to.deep.equal({ name: 'Org Ltd', domain: 'app.example', contact: 'privacy@last.example' })
    expect(noticeCompany({ organisation: null, app: { appName: 'My test app' }, lastCompany })).to.deep.equal(lastCompany)
    expect(noticeCompany({ organisation, app: {} })).to.deep.equal({ name: 'Org Ltd', domain: 'org.example', contact: '' })
    expect(noticeCompany({ organisation: null, app: { appName: 'My test app' } })).to.deep.equal({ name: '', domain: '', contact: '' })
  })

  it('has a form field, with help, for everything in the form', () => {
    const fields = [...NOTICE_FIELDS, DISPLAYED_TEXT_FIELD, WHAT_CHANGED_FIELD]
    expect(fields.map(field => field.name)).to.have.members(Object.keys(emptyNoticeForm()))
    fields.forEach(field => expect(field.help, field.name).to.be.a('string'))
  })

  it('finds the problems the API would', () => {
    expect(noticeProblems(toNoticeForm(content))).to.deep.equal({})
    expect(noticeProblems(emptyNoticeForm())).to.include.keys('companyName', 'dataItems', 'displayedText')
    const broken = { ...toNoticeForm(content), domain: 'https://eventco.example/', dataItems: 'Name; Email', whatChanged: 'x'.repeat(2001) }
    expect(noticeProblems(broken)).to.have.all.keys('domain', 'dataItems', 'whatChanged')
  })
})

describe('consentFormat daily chart', () => {
  const rows = [
    { date: '2026-12-01', noticeVersion: 1, agreed: 3 },
    { date: '2026-12-03', noticeVersion: 1, agreed: 1 },
    { date: '2026-12-03', noticeVersion: 2, agreed: 4 }
  ]
  const stats = { from: '2026-12-01', to: '2026-12-04', agreedByDay: rows }

  it('fills in the days the API leaves out', () => {
    const days = chartDays(stats, chartSeries(2))
    expect(days.map(day => day.values)).to.deep.equal([[3, 0], [0, 0], [1, 4], [0, 0]])
    expect(days.map(day => day.total)).to.deep.equal([3, 0, 5, 0])
  })

  it('counts all notices together when none is chosen', () => {
    expect(chartDays(stats, chartSeries(0))[2].values).to.deep.equal([5])
  })

  it('puts the oldest versions in one part after four', () => {
    const series = chartSeries(6)
    expect(series.map(item => item.label)).to.deep.equal(['Versions 1 to 3', 'Version 4', 'Version 5', 'Version 6'])
    expect([1, 2, 3, 4, 5, 6].map(version => series.filter(item => item.includes(version)).length)).to.deep.equal([1, 1, 1, 1, 1, 1])
  })

  it('leaves today out of the average', () => {
    const summary = chartSummary(chartDays(stats, chartSeries(2)), '2026-12-03')
    expect(summary).to.include({ total: 8, average: 1.5, includesToday: true })
    expect(summary.busiest.date).to.equal('2026-12-03')
  })

  it('has whole-number ticks that reach the highest bar', () => {
    [1, 3, 7, 95, 310, 12345].forEach(max => {
      const ticks = axisTicks(max)
      expect(ticks[ticks.length - 1]).to.be.at.least(max)
      expect(ticks.every(Number.isInteger)).to.equal(true)
      expect(ticks.length).to.be.below(8)
    })
    expect(axisTicks(0)).to.deep.equal([0, 1])
  })
})

describe('consentFormat request status', () => {
  const agreedAt = '2026-12-15T10:42:00Z'
  const usedAt = '2026-12-15T10:43:00Z'
  const validUntil = '2026-12-15T11:00:00Z'

  it('says until when a request waits, and never that an expired one was refused', () => {
    const open = { status: 'open', validUntil, agreedAt: null, usedAt: null }
    expect(requestStatus(open).label).to.equal('Waiting for the user')
    expect(requestStatusNote(open, IST)).to.equal('Until 15 Dec 2026, 16:30')
    expect(requestStatus({ ...open, status: 'expired' }).label).to.equal('Expired')
    expect(requestStatusNote({ ...open, status: 'expired' }, IST)).to.equal('15 Dec 2026, 16:30')
  })

  it('shows when the user agreed, or else when the record was saved', () => {
    expect(requestStatusNote({ status: 'used', agreedAt, usedAt, validUntil }, IST)).to.equal('15 Dec 2026, 16:12')
    expect(requestStatusNote({ status: 'used', agreedAt: null, usedAt, validUntil }, IST)).to.equal('15 Dec 2026, 16:13')
  })

  it('does not wait for a user who agreed already', () => {
    expect(requestStatus({ status: 'open', agreedAt }).label).to.equal('Agreed, not verified yet')
    expect(requestStatus({ status: 'expired', agreedAt }).label).to.equal('Expired')
    expect(requestStatusNote({ status: 'expired', agreedAt, validUntil }, IST)).to.contain('not verified in time')
  })

  it('turns a list filter into the API query, and ignores an unknown one', () => {
    expect(requestFilterQuery('proof-failed')).to.deep.equal({ status: 'used', proofStatus: 'failed' })
    expect(requestFilterQuery('nonsense')).to.deep.equal({})
  })
})
