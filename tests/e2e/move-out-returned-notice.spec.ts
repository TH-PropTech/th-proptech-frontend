import { expect, test, type Page } from '@playwright/test'
import { CONTRACT_ID, buildContractView, stage } from './fixtures/contract-view'

/**
 * Sau khi hợp đồng chấm dứt, khách chưa có biên bản trả nhà thấy cảnh báo quá hạn
 * trả nhà, báo "Tôi đã trả nhà", rồi thấy hạn chủ nhà ghi biên bản. Mock toàn bộ backend.
 */
const json = (data: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ success: true, data, error: null }),
})
const notFound = {
  status: 404,
  contentType: 'application/json',
  body: JSON.stringify({
    success: false,
    data: null,
    error: { code: 'HTTP_404', message: 'NOT_FOUND' },
  }),
}

function terminatedView(returnNotice: Record<string, unknown> | null) {
  const view = buildContractView({
    depositStatus: 'paid',
    consentGiven: true,
    contractStatus: 'terminated',
    tenantSigned: true,
    landlordSigned: true,
    ledgerStatus: 'confirmed-simulation',
    ledgerTxHash: 'tx-1',
    stages: [
      stage('document', 'done'),
      stage('deposit', 'done'),
      stage('signing', 'done'),
      stage('move-out', 'active'),
    ],
    activeStage: 'move-out',
    nextActions: [],
  })
  return {
    ...view,
    contract: {
      ...view.contract,
      terminationRequestId: 'req-1',
      terminationEffectiveAt: '2020-03-01T00:00:00.000Z',
      moveOutReturnNotice: returnNotice,
    },
    flow: {
      ...view.flow,
      moveOut: { phase: 'awaiting-move-out', handoverStatus: null },
    },
  }
}

async function mockMoveOut(page: Page): Promise<void> {
  await page.route(`**/contracts/${CONTRACT_ID}/audit-events`, route =>
    route.fulfill(notFound)
  )
  await page.route(`**/move-out-handovers/contract/${CONTRACT_ID}`, route =>
    route.fulfill(notFound)
  )
  await page.route(
    `**/deposit-settlement-statements/contract/${CONTRACT_ID}`,
    route => route.fulfill(notFound)
  )
}

test('tenant reports the apartment returned after the termination date', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'user',
      JSON.stringify({ id: 'tenant-1', roles: ['tenant'] })
    )
  })
  let view = terminatedView(null)
  await page.route(`**/contracts/${CONTRACT_ID}/view`, route =>
    route.fulfill(json(view))
  )
  await mockMoveOut(page)
  let posted: Record<string, unknown> | undefined
  await page.route(
    `**/move-out-handovers/contract/${CONTRACT_ID}/returned-notice`,
    async route => {
      posted = route.request().postDataJSON() as Record<string, unknown>
      view = terminatedView({
        returnedAt: '2030-03-05T05:00:00.000Z',
        note: null,
        recordDueAt: '2999-01-01T00:00:00.000Z',
        overdueRemindedAt: null,
      })
      await route.fulfill(
        json({
          returnedAt: '2030-03-05T05:00:00.000Z',
          note: null,
          recordDueAt: '2999-01-01T00:00:00.000Z',
        })
      )
    }
  )

  await page.goto(`/contracts/${CONTRACT_ID}/steps/move-out`)
  const card = page.getByTestId('move-out-returned-notice')
  await expect(card.getByText('Quá hạn trả nhà')).toBeVisible()

  await card.getByLabel('Ngày trả nhà').fill('2020-03-05')
  await card.getByRole('button', { name: 'Tôi đã trả nhà' }).click()

  await expect(card.getByText('Đã báo trả nhà')).toBeVisible()
  expect(posted?.returnedAt).toEqual(expect.any(String))
  await expect(
    card.getByRole('button', { name: 'Tôi đã trả nhà' })
  ).toHaveCount(0)
})
