import get from 'lodash/get'
import axios from 'axios'

import { getAPIHostname } from './apiTarget'

export interface CreateStableFXQuotePayload {
  type?: 'tradable' | 'reference'
  from: {
    amount?: number
    currency: string
  }
  to: {
    amount?: number
    currency: string
  }
  tenor?: 'instant' | 'hourly' | 'daily' | 'custom'
  recipientAddress?: string
}

export interface CreateStableFXTradePayload {
  idempotencyKey: string
  quoteId: string
  address?: string
  signature?: string
  message?: StableFXPermit2TradeMessage
}

export interface Consideration {
  quoteId: string
  base: string
  quote: string
  quoteAmount: number
  baseAmount: number
  maturity: number
}

export interface StableFXPermit2TradeMessage {
  permitted: {
    token: string
    amount: number
  }
  spender: string
  nonce: number
  deadline: number
  witness: {
    consideration: Consideration
    recipient: string
    fee: number
  }
}

export interface CreatePiFXSignaturePayload {
  tradeId: string
  address: string
  details: StableFXPermit2TradeMessage
  signature: string
}

export interface DelegateFundingAuthorizationPermit2 {
  permitted: { token: string; amount: string | number }
  spender: string
  nonce: string | number
  deadline: string | number
  witness: {
    id: string | number
    funder: string
    recipient: string
    token: string
    amount: string | number
  }
}

export interface DelegateFundingWitnessPermit2 {
  permitted: { token: string; amount: string | number }
  spender: string
  nonce: string | number
  deadline: string | number
  witness: { id: string | number; recipient: string }
}

export interface FundingPresignPayload {
  contractTradeIds: string[]
  fundingMode: 'gross' | 'net' | 'delegate' | 'net_delegate'
  type: 'maker' | 'taker'
  funderAddress?: string
  recipientAddress?: string
}

export interface SingleTradeWitnessPermit2 {
  permitted: {
    token: string
    amount: number
  }
  spender: string
  nonce: number
  deadline: number
  witness: {
    id: number
  }
}

export interface BatchTradeWitnessPermit2 {
  permitted: Array<{
    token: string
    amount: number
  }>
  spender: string
  nonce: number
  deadline: number
  witness: {
    ids: number[]
  }
}

export interface StableFXFundPayload {
  type: 'maker' | 'taker'
  signature: string
  fundingMode: 'gross' | 'net' | 'delegate' | 'net_delegate'
  permit2:
    | SingleTradeWitnessPermit2
    | BatchTradeWitnessPermit2
    | DelegateFundingAuthorizationPermit2
  funderPermit2?: DelegateFundingWitnessPermit2
  funderSignature?: string
}

export interface SettlementAdvanceCurrencyAmount {
  currency: string
  amount: string
}

export interface ReserveSettlementAdvancePayload {
  idempotencyKey: string
  advance: SettlementAdvanceCurrencyAmount
}

export interface SettlementAdvancePresignPayload {
  tradeId: string
}

export interface DelegateFundingPermit2 {
  permitted: {
    token: string
    amount: string
  }
  spender: string
  nonce: string
  deadline: string
  witness: Record<string, unknown>
}

export interface RequestSettlementAdvancePayload {
  idempotencyKey: string
  tradeId: string
  permit2: DelegateFundingPermit2
  signature: string
}

export interface RepaySettlementAdvancePayload {
  idempotencyKey: string
  amount: SettlementAdvanceCurrencyAmount
}

const instance = axios.create({
  baseURL: getAPIHostname(),
})

const STABLEFX_TRADES_PATH = '/v1/exchange/stablefx/trades'
const STABLEFX_QUOTES_PATH = '/v1/exchange/stablefx/quotes'
const STABLEFX_SIGNATURES_PATH = '/v1/exchange/stablefx/signatures'
const STABLEFX_FUND_PATH = '/v1/exchange/stablefx/fund'
const STABLEFX_SETTLEMENT_ADVANCE_PATH =
  '/v1/exchange/stablefx/settlementAdvances'
/**
 * Global error handler:
 * Intercepts all axios reponses and maps
 * to errorHandler object
 */
instance.interceptors.response.use(
  function (response) {
    if (get(response, 'data.data')) {
      return response.data.data
    }
    return response
  },
  function (error) {
    let response = get(error, 'response')
    if (!response) {
      response = error.toJSON()
    }
    return Promise.reject(response)
  },
)

const nullIfEmpty = (prop: string | undefined) => {
  if (prop === '') {
    return undefined
  }
  return prop
}

/** Returns the axios instance */
function getInstance() {
  return instance
}

/**
 * Create StableFX Quote
 */
function createQuote(payload: CreateStableFXQuotePayload) {
  if (!payload.from.amount) {
    delete payload.from.amount
  }
  if (!payload.to.amount) {
    delete payload.to.amount
  }

  return instance.post(STABLEFX_QUOTES_PATH, payload)
}

/**
 * Create StableFX Trade
 */
function createTrade(payload: CreateStableFXTradePayload) {
  return instance.post(STABLEFX_TRADES_PATH, payload)
}

/**
 * Get StableFX Trades
 */
function getTrades(
  startCreateDateInclusive?: string,
  endCreateDateInclusive?: string,
  statuses?: string,
  type?: string,
  pageAfter?: string,
  pageBefore?: string,
  pageSize?: string,
  startUpdateDateInclusive?: string,
  endUpdateDateInclusive?: string,
) {
  const queryParams = {
    startCreateDateInclusive: nullIfEmpty(startCreateDateInclusive),
    endCreateDateInclusive: nullIfEmpty(endCreateDateInclusive),
    status: nullIfEmpty(statuses),
    type: nullIfEmpty(type),
    pageAfter: nullIfEmpty(pageAfter),
    pageBefore: nullIfEmpty(pageBefore),
    pageSize: nullIfEmpty(pageSize),
    updatedFrom: nullIfEmpty(startUpdateDateInclusive),
    updatedTo: nullIfEmpty(endUpdateDateInclusive),
  }

  return instance.get(STABLEFX_TRADES_PATH, { params: queryParams })
}

/**
 * Get StableFX Trade
 */
function getTrade(tradeId: string, type?: string) {
  const url = `${STABLEFX_TRADES_PATH}/${tradeId}`
  const queryParams = {
    type: nullIfEmpty(type),
  }

  return instance.get(url, { params: queryParams })
}

/**
 * Register StableFX Signature
 */
function registerSignature(payload: CreatePiFXSignaturePayload) {
  return instance.post(STABLEFX_SIGNATURES_PATH, payload)
}

/**
 * Get presign data for signing
 */
function getPresignData(tradeId: string, recipientAddress: string) {
  const url = `/v1/exchange/stablefx/signatures/presign/${tradeId}`
  return instance.get(url, { params: { recipientAddress } })
}

/**
 * Get funding presign data
 */
function getFundingPresignData(payload: FundingPresignPayload) {
  const url = '/v1/exchange/stablefx/signatures/funding/presign'
  return instance.post(url, payload)
}

/**
 * Fund StableFX Trade
 * Note: 'net' funding mode is only available for makers
 */
function fund(payload: StableFXFundPayload) {
  if (
    (payload.fundingMode === 'net' || payload.fundingMode === 'net_delegate') &&
    payload.type !== 'maker'
  ) {
    throw new Error(
      'Net and net_delegate funding modes are only available for makers',
    )
  }
  return instance.post(STABLEFX_FUND_PATH, payload)
}

/**
 * Get StableFX Trade Fees
 */
function getFees(tradeId: string, type?: 'maker' | 'taker') {
  const url = `/v1/exchange/stablefx/fees/${tradeId}`
  const params = type ? { type } : {}
  return instance.get(url, { params })
}

/**
 * Get StableFX Settlement Advance Credit Line
 */
function getSettlementAdvanceCreditLine() {
  return instance.get(`${STABLEFX_SETTLEMENT_ADVANCE_PATH}/credit`)
}

/**
 * Reserve a StableFX Settlement Advance
 */
function reserveSettlementAdvance(payload: ReserveSettlementAdvancePayload) {
  return instance.post(`${STABLEFX_SETTLEMENT_ADVANCE_PATH}/reserve`, payload)
}

/**
 * Cancel a StableFX Settlement Advance Reservation
 */
function cancelSettlementAdvanceReservation(reservationId: string) {
  const url = `${STABLEFX_SETTLEMENT_ADVANCE_PATH}/reservations/${reservationId}/cancel`
  return instance.post(url)
}

/**
 * Get presign data for a StableFX Settlement Advance
 */
function getSettlementAdvancePresignData(
  payload: SettlementAdvancePresignPayload,
) {
  const url = `${STABLEFX_SIGNATURES_PATH}/settlementAdvances/presign`
  return instance.post(url, payload)
}

/**
 * Request a StableFX Settlement Advance
 */
function requestSettlementAdvance(payload: RequestSettlementAdvancePayload) {
  return instance.post(STABLEFX_SETTLEMENT_ADVANCE_PATH, payload)
}

/**
 * Get a StableFX Settlement Advance by ID
 */
function getSettlementAdvance(advanceId: string) {
  return instance.get(`${STABLEFX_SETTLEMENT_ADVANCE_PATH}/${advanceId}`)
}

/**
 * List StableFX Settlement Advances
 */
function getSettlementAdvances(
  statuses?: string,
  startCreateDateInclusive?: string,
  endCreateDateInclusive?: string,
  pageAfter?: string,
  pageBefore?: string,
  pageSize?: string,
) {
  const queryParams = {
    status: nullIfEmpty(statuses),
    startCreateDateInclusive: nullIfEmpty(startCreateDateInclusive),
    endCreateDateInclusive: nullIfEmpty(endCreateDateInclusive),
    pageAfter: nullIfEmpty(pageAfter),
    pageBefore: nullIfEmpty(pageBefore),
    pageSize: nullIfEmpty(pageSize),
  }

  return instance.get(STABLEFX_SETTLEMENT_ADVANCE_PATH, {
    params: queryParams,
  })
}

/**
 * Repay a StableFX Settlement Advance
 */
function repaySettlementAdvance(payload: RepaySettlementAdvancePayload) {
  return instance.post(
    `${STABLEFX_SETTLEMENT_ADVANCE_PATH}/repayments`,
    payload,
  )
}

/**
 * Get a StableFX Settlement Advance Repayment by ID
 */
function getSettlementAdvanceRepayment(repaymentId: string) {
  const url = `${STABLEFX_SETTLEMENT_ADVANCE_PATH}/repayments/${repaymentId}`
  return instance.get(url)
}

export default {
  getInstance,
  createQuote,
  createTrade,
  getTrades,
  getTrade,
  registerSignature,
  getPresignData,
  getFundingPresignData,
  fund,
  getFees,
  getSettlementAdvanceCreditLine,
  reserveSettlementAdvance,
  cancelSettlementAdvanceReservation,
  getSettlementAdvancePresignData,
  requestSettlementAdvance,
  getSettlementAdvance,
  getSettlementAdvances,
  repaySettlementAdvance,
  getSettlementAdvanceRepayment,
}
