import { expect, test, type Page, type Route } from '@playwright/test'
import {
  CONTRACT_ID,
  LANDLORD_ID,
  TENANT_ID,
  buildContractView,
  stage,
} from './fixtures/contract-view'

/**
 * Bốn chức năng theo góp ý hội đồng, mock toàn bộ backend:
 * bảo trì trong bước nhận nhà, đánh giá sau khi hợp đồng kết thúc,
 * mục khiếu nại / tranh chấp, nhắn tin trực tiếp.
 */

const ok = (data: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ success: true, data, error: null }),
})

async function loginAs(
  page: Page,
  userId: string,
  role: string
): Promise<void> {
  await page.addInitScript(
    ([id, r]) => {
      window.localStorage.setItem('accessToken', 'e2e-token')
      window.localStorage.setItem(
        'user',
        JSON.stringify({ id, _id: id, roles: [r] })
      )
    },
    [userId, role]
  )
}

async function mockView(
  page: Page,
  status: string,
  activeStage: string
): Promise<void> {
  const keys = [
    'document',
    'deposit',
    'signing',
    'ledger',
    'move-in',
    'move-out',
  ]
  const activeIndex = keys.indexOf(activeStage)
  const view = buildContractView({
    depositStatus: 'paid',
    consentGiven: true,
    depositPaidAt: '2030-01-10T02:00:00.000Z',
    depositTxHash: '0xdeposit',
    contractStatus: status,
    tenantSigned: true,
    landlordSigned: true,
    ledgerStatus: 'confirmed-simulation',
    ledgerTxHash: '0xledger',
    stages: keys.map((key, index) =>
      stage(
        key,
        index < activeIndex
          ? 'done'
          : index === activeIndex
            ? 'active'
            : 'upcoming'
      )
    ),
    activeStage,
    nextActions: [],
  })
  await page.route(`**/contracts/${CONTRACT_ID}/view`, route =>
    route.fulfill(ok(view))
  )
  await page.route(`**/contracts/${CONTRACT_ID}/audit-events`, route =>
    route.fulfill(ok([]))
  )
}

const pendingRequest = {
  id: 'mr-1',
  description: 'Vòi nước bồn rửa bị rỉ',
  images: [],
  status: 'pending',
  resolutionNote: null,
  createdAt: '2030-03-01T03:00:00.000Z',
  resolvedAt: null,
}

test.describe('Góp ý hội đồng: bảo trì, đánh giá, khiếu nại, nhắn tin', () => {
  test('khách thuê gửi yêu cầu bảo trì trong bước nhận nhà', async ({
    page,
  }) => {
    await loginAs(page, TENANT_ID, 'tenant')
    await mockView(page, 'active', 'move-in')
    let created: Record<string, unknown> | null = null
    await page.route(
      `**/contracts/${CONTRACT_ID}/maintenance-requests`,
      async (route: Route) => {
        if (route.request().method() === 'POST') {
          created = route.request().postDataJSON() as Record<string, unknown>
          await route.fulfill(
            ok({ ...pendingRequest, description: created.description })
          )
          return
        }
        await route.fulfill(
          ok(
            created
              ? [{ ...pendingRequest, description: created.description }]
              : []
          )
        )
      }
    )

    await page.goto(`/contracts/${CONTRACT_ID}/steps/move-in`)
    const panel = page.getByTestId('maintenance-panel')
    await expect(panel).toBeVisible()
    await expect(panel.getByText('Chưa có yêu cầu bảo trì nào.')).toBeVisible()

    await panel.getByLabel('Mô tả sự cố').fill('Điều hòa phòng ngủ không lạnh')
    await panel.getByRole('button', { name: 'Gửi yêu cầu' }).click()

    await expect(panel.getByText('Điều hòa phòng ngủ không lạnh')).toBeVisible()
    await expect(panel.getByText('Chờ xử lý')).toBeVisible()
    expect(created).toMatchObject({
      description: 'Điều hòa phòng ngủ không lạnh',
      images: [],
    })
  })

  test('chủ nhà đánh dấu yêu cầu bảo trì đã xử lý', async ({ page }) => {
    await loginAs(page, LANDLORD_ID, 'landlord')
    await mockView(page, 'active', 'move-in')
    let resolved = false
    await page.route(
      `**/contracts/${CONTRACT_ID}/maintenance-requests`,
      route =>
        route.fulfill(
          ok([
            resolved
              ? {
                  ...pendingRequest,
                  status: 'resolved',
                  resolvedAt: '2030-03-02T03:00:00.000Z',
                }
              : pendingRequest,
          ])
        )
    )
    await page.route(
      `**/contracts/${CONTRACT_ID}/maintenance-requests/mr-1/resolve`,
      route => {
        resolved = true
        return route.fulfill(ok({ ...pendingRequest, status: 'resolved' }))
      }
    )

    await page.goto(`/contracts/${CONTRACT_ID}/steps/move-in`)
    const panel = page.getByTestId('maintenance-panel')
    await expect(panel.getByTestId('maintenance-form')).toHaveCount(0)
    await panel.getByRole('button', { name: 'Đã xử lý' }).click()
    await expect(panel.getByText('Đã xử lý', { exact: true })).toBeVisible()
    expect(resolved).toBe(true)
  })

  test('khách thuê đánh giá căn hộ sau khi hợp đồng kết thúc', async ({
    page,
  }) => {
    await loginAs(page, TENANT_ID, 'tenant')
    await mockView(page, 'completed', 'move-out')
    let review: Record<string, unknown> | null = null
    await page.route(`**/contracts/${CONTRACT_ID}/review`, async route => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON() as Record<string, unknown>
        review = {
          id: 'rv-1',
          authorName: 'Trần Văn T.',
          ratings: body.ratings,
          overall: 4.5,
          comment: body.comment,
          createdAt: '2030-04-01T00:00:00.000Z',
        }
        await route.fulfill(ok(review))
        return
      }
      await route.fulfill(ok(review))
    })

    await page.goto(`/contracts/${CONTRACT_ID}/steps/move-out`)
    const panel = page.getByTestId('contract-review-panel')
    await expect(panel.getByTestId('contract-review-form')).toBeVisible()
    for (const label of [
      'Mức độ phản hồi 5 sao',
      'Chất lượng căn hộ 4 sao',
      'Hỗ trợ bảo trì 4 sao',
      'Thực hiện cam kết 5 sao',
    ]) {
      await panel.getByRole('button', { name: label }).click()
    }
    await panel.getByLabel('Nhận xét').fill('Căn hộ sạch, chủ nhà hỗ trợ nhanh')
    await panel.getByRole('button', { name: 'Gửi đánh giá' }).click()

    await expect(panel.getByTestId('contract-review-submitted')).toBeVisible()
    await expect(panel.getByTestId('contract-review-form')).toHaveCount(0)
    expect(review).toMatchObject({
      ratings: { responsiveness: 5, quality: 4, maintenance: 4, commitment: 5 },
    })
  })

  test('mục khiếu nại / tranh chấp hướng dẫn và tải gói bằng chứng', async ({
    page,
  }) => {
    await loginAs(page, TENANT_ID, 'tenant')
    await mockView(page, 'active', 'move-in')
    await page.route(`**/contracts/${CONTRACT_ID}/evidence-package`, route =>
      route.fulfill({
        status: 200,
        contentType: 'application/zip',
        headers: {
          'content-disposition':
            'attachment; filename="evidence-HD-2030-001-r1.zip"',
        },
        body: 'fixture zip bytes',
      })
    )

    await page.goto(`/contracts/${CONTRACT_ID}`)
    // Hợp đồng đang hiệu lực: nhóm "Bằng chứng và nhật ký" gập sẵn, mở ra.
    await page.getByRole('button', { name: 'Bằng chứng và nhật ký' }).click()
    const card = page.getByTestId('contract-dispute-card')
    await expect(card).toBeVisible()
    await expect(card.getByText(/không phân xử/)).toBeVisible()
    const download = page.waitForEvent('download')
    await card.getByRole('button', { name: 'Tải gói bằng chứng' }).click()
    expect((await download).suggestedFilename()).toContain('.zip')
  })

  test('nhắn tin: hộp thư hiện hội thoại và gửi tin qua API', async ({
    page,
  }) => {
    await loginAs(page, TENANT_ID, 'tenant')
    const conversation = {
      id: 'cv-1',
      apartmentId: 'prop-1',
      apartmentTitle: 'Căn hộ Sunrise City',
      apartmentImage: null,
      otherUserId: LANDLORD_ID,
      otherUserName: 'Lê Thị Chủ',
      myRole: 'tenant',
      lastMessage: null,
      unreadCount: 0,
      updatedAt: '2030-03-01T00:00:00.000Z',
    }
    const sent: Array<Record<string, unknown>> = []
    await page.route('**/conversations', route =>
      route.fulfill(ok([conversation]))
    )
    await page.route('**/conversations/cv-1/read', route =>
      route.fulfill(ok(null))
    )
    await page.route(/\/conversations\/cv-1\/messages(\?.*)?$/, async route => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON() as Record<string, unknown>
        sent.push(body)
        await route.fulfill(
          ok({
            id: 'msg-1',
            conversationId: 'cv-1',
            senderId: TENANT_ID,
            content: body.content,
            clientMessageId: body.clientMessageId,
            createdAt: '2030-03-01T01:00:00.000Z',
          })
        )
        return
      }
      await route.fulfill(ok([]))
    })

    await page.goto('/messages')
    const inbox = page.getByTestId('messages-inbox')
    await expect(inbox.getByText('Lê Thị Chủ').first()).toBeVisible()
    await inbox.getByLabel('Nội dung tin nhắn').fill('Căn còn trống không ạ?')
    await inbox.getByRole('button', { name: 'Gửi tin nhắn' }).click()

    await expect(inbox.getByTestId('chat-message')).toHaveCount(1)
    await expect(inbox.getByText('Căn còn trống không ạ?')).toBeVisible()
    expect(sent[0]).toMatchObject({ content: 'Căn còn trống không ạ?' })
    expect(typeof sent[0]?.clientMessageId).toBe('string')
  })
})
