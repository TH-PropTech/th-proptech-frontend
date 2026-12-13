import * as React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  isContractRouteStep,
  type ContractRouteStep,
} from '@/features/contracts'
import { SharedContractStepFlow } from '@/widgets/contract-workspace'

interface ContractStepPageProps {
  params: Promise<{ id: string; step: string }>
}

const STEP_TITLE_MAP: Record<ContractRouteStep, string> = {
  document: 'Đọc hợp đồng',
  deposit: 'Đặt cọc',
  signing: 'Ký số',
  ledger: 'Kích hoạt',
  'move-in': 'Nhận nhà',
  'move-out': 'Trả nhà',
}

export async function generateMetadata({
  params,
}: ContractStepPageProps): Promise<Metadata> {
  const { step } = await params
  const stepLabel = isContractRouteStep(step)
    ? STEP_TITLE_MAP[step]
    : 'Chi tiết bước'
  return {
    title: `${stepLabel} · Hợp đồng | TH-PropTech`,
  }
}

export default async function ContractStepPage({
  params,
}: ContractStepPageProps): Promise<React.ReactElement> {
  const { id, step } = await params

  if (!isContractRouteStep(step)) {
    notFound()
  }

  return <SharedContractStepFlow contractId={id} step={step} />
}
