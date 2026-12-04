import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  checkSubmission, formatBytes, MAX_SUBMISSION_BYTES, safeFileName, submissionType,
} from './projectUploads.js'

const file = (name, size = 1000) => ({ name, size })

describe('project uploads', () => {
  it('types a file by its extension, case-insensitively, and refuses the rest', () => {
    expect(submissionType(file('Report.PDF'))).toBe('application/pdf')
    expect(submissionType(file('grover.ipynb'))).toBe('application/x-ipynb+json')
    expect(submissionType(file('main.py'))).toBe('text/x-python')
    expect(submissionType(file('run.exe'))).toBeNull()
    expect(submissionType(file('noextension'))).toBeNull()
    expect(submissionType(file('.pdf'))).toBeNull()
  })

  it('names the first problem with a submission, or none', () => {
    expect(checkSubmission({ file: file('a.pdf'), title: '  ' })).toMatch(/title/)
    expect(checkSubmission({ file: null, title: 'Grover' })).toMatch(/Choose a file/)
    expect(checkSubmission({ file: file('a.pdf', 0), title: 'Grover' })).toMatch(/empty/)
    expect(checkSubmission({ file: file('a.pdf', MAX_SUBMISSION_BYTES + 1), title: 'Grover' })).toMatch(/25 MB/)
    expect(checkSubmission({ file: file('a.exe'), title: 'Grover' })).toMatch(/cannot be uploaded/)
    expect(checkSubmission({ file: file('a.pdf'), title: 'Grover' })).toBeNull()
  })

  it('makes a storage-safe key from any file name', () => {
    expect(safeFileName('My Report (final).pdf')).toBe('My_Report_final_.pdf')
    expect(safeFileName('../../etc/passwd')).toBe('etc_passwd')
    expect(safeFileName('')).toBe('file')
    expect(safeFileName('a'.repeat(300) + '.pdf').length).toBeLessThanOrEqual(120)
  })

  it('formats sizes for the list', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB')
  })

  it('accepts exactly the types the bucket in migration 0023 allows', () => {
    const sql = readFileSync(
      resolve(__dirname, '../../../../supabase/migrations/0023_project_submissions.sql'), 'utf8',
    )
    // The bucket's list is the only quoted MIME type in the migration.
    const bucketTypes = new Set([...sql.matchAll(/'([a-z]+\/[a-z0-9.+-]+)'/g)].map(m => m[1]))
    const clientTypes = ['pdf', 'zip', 'ipynb', 'json', 'txt', 'py', 'md', 'csv', 'png', 'jpg']
      .map(ext => submissionType(file(`x.${ext}`)))
    for (const type of clientTypes) expect(bucketTypes.has(type), type).toBe(true)
    expect(MAX_SUBMISSION_BYTES).toBe(26214400)
    expect(sql).toContain('26214400')
  })
})
