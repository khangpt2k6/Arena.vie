const DATASET_PATH = '/candidateTest/v3/problem/dataset'
const RESULT_PATH = '/candidateTest/v3/problem/result'

/** One call from the dataset. Start is inclusive, end is exclusive. */
class CallRecord {
  constructor(customerId, callId, start, end) {
    this.customerId = customerId
    this.callId = callId
    this.start = start
    this.end = end
  }
}

/** Fetches the call records once, computes the daily peaks and posts them. */
class ConcurrencyReport {
  constructor(client) {
    throw new Error('Not implemented')
  }

  /** GET the dataset, POST {"results": [...]}, return the POST status. */
  submit() {
    throw new Error('Not implemented')
  }
}
