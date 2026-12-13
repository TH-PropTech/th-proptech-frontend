'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import type { Route } from 'next'
import { toast } from 'sonner'
import type { UseProfileReturn } from './types'
import {
  DEFAULT_PROFILE_TAB,
  resolveProfileTab,
  type ProfileRole,
  type ProfileTab,
} from './profile-tabs'
import { useProfileMaintenance } from './use-profile-maintenance'
import { useProfileAppointments } from './use-profile-appointments'
import { useLandlordPortfolio } from './use-landlord-portfolio'
import { uploadAndProcessCccd } from './ocr-utils'
import { getMyKyc } from '../api/kyc-api'

// Re-export types for convenience
export type { Property, MaintenanceTicket, UseProfileReturn } from './types'

const EMPTY_KYC = {
  fullName: '',
  cccdNumber: '',
  dob: '',
  address: '',
  gender: '',
  nationality: '',
  placeOfOrigin: '',
  issueDate: '',
  placeOfIssue: '',
}

const ROLE_STORAGE_KEY = 'profile.role'

function readRememberedRole(): 'tenant' | 'landlord' | null {
  try {
    const value = localStorage.getItem(ROLE_STORAGE_KEY)
    return value === 'tenant' || value === 'landlord' ? value : null
  } catch {
    return null
  }
}

function rememberRole(role: 'tenant' | 'landlord'): void {
  try {
    localStorage.setItem(ROLE_STORAGE_KEY, role)
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn đổi vai trong phiên hiện tại.
  }
}

export function useProfile(): UseProfileReturn {
  const router = useRouter()
  const [role, setRole] = React.useState<ProfileRole>('tenant')
  const roleRef = React.useRef<ProfileRole>(role)
  React.useEffect(() => {
    roleRef.current = role
  }, [role])
  const [activeTab, setActiveTabState] =
    React.useState<ProfileTab>(DEFAULT_PROFILE_TAB)

  const setActiveTab = React.useCallback(
    (action: React.SetStateAction<ProfileTab>) => {
      // Tính next ngoài updater của setState: router.replace là side effect,
      // gọi trong updater sẽ chạy lúc render và báo lỗi setState-in-render.
      const next = typeof action === 'function' ? action(activeTab) : action
      setActiveTabState(next)
      try {
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search)
          if (params.get('tab') !== next) {
            params.set('tab', next)
            if (!params.has('role') && role) {
              params.set('role', role)
            }
            const search = params.toString()
            const query = search ? `?${search}` : ''
            router.replace(`/profile${query}` as Route, { scroll: false })
          }
        }
      } catch (e) {
        console.error(e)
      }
    },
    [router, role, activeTab]
  )
  const portfolio = useLandlordPortfolio(role === 'landlord')

  // Security
  const [notifChannels, setNotifChannels] = React.useState({
    email: true,
    push: true,
  })

  // Wallet
  const [isWalletConnected, setIsWalletConnected] = React.useState(false)
  const [walletAddress, setWalletAddress] = React.useState('')
  const [usdtBalance, setUsdtBalance] = React.useState(0)

  // KYC
  const [kycStatus, setKycStatus] = React.useState<
    'not-started' | 'pending' | 'verified' | 'rejected'
  >('not-started')
  const isKycVerified = kycStatus === 'verified'
  const [showKycModal, setShowKycModal] = React.useState(false)
  const [isOcrLoading, setIsOcrLoading] = React.useState(false)
  const [kycForm, setKycForm] = React.useState(EMPTY_KYC)
  const [cccdUploaded, setCccdUploaded] = React.useState(false)
  const [isAuthLoaded, setIsAuthLoaded] = React.useState(false)

  React.useEffect(() => {
    const timer = setTimeout(() => {
      let roleFromUser: ProfileRole = 'tenant'
      try {
        const stored = localStorage.getItem('user')
        if (stored) {
          const u = JSON.parse(stored) as {
            roles?: string[]
            kycStatus?: 'not-started' | 'pending' | 'verified' | 'rejected'
          }
          // Backend gán ['tenant', 'landlord'] cho cả khách thuê lẫn chủ nhà nên
          // chỉ mở vai trò chủ nhà mặc định khi tài khoản không có vai trò khách thuê.
          if (u.roles?.includes('landlord') && !u.roles.includes('tenant')) {
            roleFromUser = 'landlord'
          }
          if (
            u.kycStatus === 'pending' ||
            u.kycStatus === 'verified' ||
            u.kycStatus === 'rejected'
          ) {
            setKycStatus(u.kycStatus)
          }
        }
      } catch (e) {
        console.error(e)
      } finally {
        setIsAuthLoaded(true)
      }

      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get('tab')
      const roleParam = params.get('role')

      let nextRole = roleFromUser
      if (roleParam === 'landlord' || roleParam === 'tenant') {
        nextRole = roleParam
      } else if (
        tabParam === 'listings' ||
        tabParam === 'landlord-applications'
      ) {
        nextRole = 'landlord'
      } else {
        // Không có ?role: mở lại vai người dùng chọn lần trước (chủ nhà không phải
        // thêm ?role=landlord mỗi lần vào tab đơn thuê).
        nextRole = readRememberedRole() ?? nextRole
      }
      setRole(nextRole)

      if (tabParam) {
        setActiveTabState(resolveProfileTab(tabParam, nextRole))
      }
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  React.useEffect(() => {
    const handlePopState = () => {
      try {
        const params = new URLSearchParams(window.location.search)
        const tab = params.get('tab')
        const r = params.get('role')
        const nextRole =
          r === 'landlord' || r === 'tenant' ? r : roleRef.current
        if (tab) {
          setActiveTabState(resolveProfileTab(tab, nextRole))
        }
        if (nextRole !== roleRef.current) {
          setRole(nextRole)
        }
      } catch {
        // ignore
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const refreshKycStatus = React.useCallback(async (): Promise<void> => {
    const record = await getMyKyc()
    setKycStatus(record?.status ?? 'not-started')
    if (record) {
      setKycForm({
        fullName: record.fullName ?? '',
        cccdNumber: record.idCardNumber,
        dob: record.dateOfBirth ?? '',
        address: record.placeOfResidence ?? '',
        gender: record.gender ?? '',
        nationality: record.nationality ?? '',
        placeOfOrigin: record.placeOfOrigin ?? '',
        issueDate: record.issueDate ?? '',
        placeOfIssue: record.placeOfIssue ?? '',
      })
    }
  }, [])

  React.useEffect(() => {
    if (typeof window === 'undefined' || !localStorage.getItem('accessToken')) {
      return
    }
    const timer = setTimeout(() => {
      void refreshKycStatus().catch(error => {
        console.warn('Could not load current KYC status', error)
      })
    }, 0)
    return () => clearTimeout(timer)
  }, [refreshKycStatus])

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('kyc') === 'true' && !isKycVerified) {
        timer = setTimeout(() => {
          setShowKycModal(true)
        }, 0)
      }
    }
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [isKycVerified])

  const {
    maintenanceTickets,
    status: maintenanceStatus,
    retry: retryMaintenance,
    newTicketTitle,
    setNewTicketTitle,
    newTicketDesc,
    setNewTicketDesc,
    handleNewMaintenanceTicket,
    handleApproveTicket,
  } = useProfileMaintenance()

  const {
    appointments,
    statusCounts: appointmentStatusCounts,
    statusFilter: appointmentFilter,
    setStatusFilter: setAppointmentFilter,
    loading: appointmentsLoading,
    fetchAppointments: refreshAppointments,
    handleApproveAppointment,
    handleRejectAppointment,
    handleCancelAppointment,
    handleCompleteAppointment,
  } = useProfileAppointments(role)

  const liveContract = React.useMemo(() => {
    if (role === 'landlord' && portfolio.isLive) {
      const firstId = portfolio.properties[0]?.id
      return (firstId && portfolio.contractByProperty[firstId]) || null
    }
    return null
  }, [
    role,
    portfolio.isLive,
    portfolio.properties,
    portfolio.contractByProperty,
  ])

  const isInitialLoading =
    !isAuthLoaded || (role === 'landlord' && portfolio.isLoading)

  const isInitialError =
    isAuthLoaded && role === 'landlord' && portfolio.isError

  const retryInitial = role === 'landlord' ? portfolio.retry : undefined

  const handleConnectWallet = (): void => {
    if (isWalletConnected) {
      setIsWalletConnected(false)
      setWalletAddress('')
      toast.info('Đã hủy liên kết ví')
      return
    }
    setIsWalletConnected(true)
    setWalletAddress(
      role === 'tenant' ? 'Ví Mộc - VM1902345678' : 'Ví Mộc - VM0438291030'
    )
    setUsdtBalance(role === 'tenant' ? 50000000 : 150000000)
    toast.success('Liên kết ví thành công!', {
      description: 'Đã liên kết tài khoản qua cổng thanh toán Ví Mộc.',
    })
  }

  const handleUploadCccd = async (imageBase64?: string): Promise<void> => {
    setIsOcrLoading(true)
    try {
      const data = await uploadAndProcessCccd(imageBase64, role)
      if (data) {
        setKycForm(data)
        setCccdUploaded(true)
      }
    } finally {
      setIsOcrLoading(false)
    }
  }

  const handleCopyText = (text: string): void => {
    navigator.clipboard.writeText(text)
    toast.success('Đã sao chép vào bộ nhớ tạm!')
  }

  const handleRoleChange = (newRole: 'tenant' | 'landlord'): void => {
    setRole(newRole)
    rememberRole(newRole)
    setIsWalletConnected(false)
    setWalletAddress('')
    // KYC gắn với tài khoản, không theo vai trò: không đặt lại khi đổi vai trò.
    const targetTab = resolveProfileTab(activeTab, newRole)
    setActiveTab(targetTab)

    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        params.set('role', newRole)
        params.set('tab', targetTab)
        const query = params.toString() ? `?${params.toString()}` : ''
        router.replace(`/profile${query}` as Route, { scroll: false })
      }
    } catch {
      // ignore
    }

    toast.info(
      `Đã chuyển sang vai trò: ${newRole === 'tenant' ? 'Khách thuê' : 'Chủ nhà'}`
    )
  }

  return {
    role,
    activeTab,
    setActiveTab,
    portfolio,
    liveContract,
    notifChannels,
    setNotifChannels,
    isWalletConnected,
    walletAddress,
    usdtBalance,
    isKycVerified,
    kycStatus,
    showKycModal,
    setShowKycModal,
    isOcrLoading,
    kycForm,
    setKycForm,
    cccdUploaded,
    setCccdUploaded,
    maintenanceTickets,
    maintenanceStatus,
    retryMaintenance,
    newTicketTitle,
    setNewTicketTitle,
    newTicketDesc,
    setNewTicketDesc,
    isInitialLoading,
    isInitialError,
    retryInitial,
    appointments,
    appointmentStatusCounts,
    appointmentFilter,
    setAppointmentFilter,
    appointmentsLoading,
    refreshAppointments,
    handleConnectWallet,
    handleUploadCccd,
    refreshKycStatus,
    handleNewMaintenanceTicket,
    handleApproveTicket,
    handleCopyText,
    handleRoleChange,
    handleApproveAppointment,
    handleRejectAppointment,
    handleCancelAppointment,
    handleCompleteAppointment,
  }
}
