// The course certificate report: three requirements and whether they hold.
// Swallows nothing (the savedCode.js policy): a page that quietly showed
// "not yet" over a network error would send the reader back to study for no
// reason.
import axios from 'axios'
import { authHeaders } from './auth.js'

export async function getCourseCertificates() {
  const res = await axios.get('/api/certificate/courses', { headers: await authHeaders() })
  return res.data
}

export async function getCertificate() {
  const res = await axios.get('/api/certificate', { headers: await authHeaders() })
  return res.data
}
