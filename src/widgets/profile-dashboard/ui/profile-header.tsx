'use client'

import * as React from 'react'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { maskIdNumber } from '@/shared/lib/mask-id-number'
import { UseProfileReturn } from '../model/use-profile'
import { LandlordHeaderWallet } from './landlord-header-wallet'
import { ProfileEditForm } from './profile-edit-form'
import { User, Briefcase, ShieldCheck, AlertCircle, Edit3 } from 'lucide-react'

interface ProfileHeaderProps {
  profile: UseProfileReturn
}

export function ProfileHeader({
  profile,
}: ProfileHeaderProps): React.ReactElement {
  const {
    role,
    isKycVerified,
    kycStatus,
    kycForm,
    setShowKycModal,
    handleRoleChange,
  } = profile

  const [userInfo, setUserInfo] = React.useState<{
    name?: string | undefined
    email?: string | undefined
    phone?: string | undefined
  } | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const raw = localStorage.getItem('user')
      if (raw) {
        return JSON.parse(raw) as {
          name?: string
          email?: string
          phone?: string
        }
      }
    } catch {
      // ignore
    }
    return null
  })
  const [showEditModal, setShowEditModal] = React.useState(false)

  const userName =
    userInfo?.name || (role === 'tenant' ? 'Khách thuê' : 'Chủ nhà')
  const userEmail = userInfo?.email || ''
  const userPhone = userInfo?.phone || ''

  return (
    <>
      {/* Top Bar: Title & Role Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <h1 className="font-marketing text-xl md:text-2xl font-bold text-fg text-left">
          Tài khoản cá nhân
        </h1>
        <div className="bg-white/80 backdrop-blur-md border border-border p-1 rounded-full flex gap-1 shadow-sm self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => handleRoleChange('tenant')}
            className={`min-h-10 px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              role === 'tenant'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted hover:text-fg'
            }`}
          >
            <User className="h-4 w-4 shrink-0" />
            Khách thuê
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('landlord')}
            className={`min-h-10 px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              role === 'landlord'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted hover:text-fg'
            }`}
          >
            <Briefcase className="h-4 w-4 shrink-0" />
            Chủ nhà
          </button>
        </div>
      </div>

      {/* User Profile Card */}
      <Card className="relative bg-white border border-border rounded-3xl p-5 md:p-6 mb-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden">
        {/* Background accent soft decoration */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center gap-5 relative z-10">
          <div className="h-16 w-16 rounded-full bg-primary-soft border-2 border-primary/20 flex items-center justify-center font-display text-xl font-bold text-primary shadow-inner shrink-0">
            {role === 'tenant' ? (
              <User className="h-7 w-7 text-primary" />
            ) : (
              <Briefcase className="h-7 w-7 text-primary" />
            )}
          </div>
          <div className="space-y-1.5 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                suppressHydrationWarning
                className="font-marketing text-xl font-bold text-fg flex items-center gap-2"
              >
                <span>{userName}</span>
              </h2>
              <Badge
                variant="outline"
                className={`uppercase tracking-wider py-0.5 whitespace-nowrap shrink-0 ${
                  isKycVerified
                    ? 'bg-success-soft text-success border-success/20'
                    : 'bg-warning-soft text-warning border-warning/20'
                }`}
              >
                {isKycVerified ? (
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Đã xác minh danh tính (
                    {role === 'tenant' ? 'Khách thuê' : 'Chủ nhà'})
                  </span>
                ) : kycStatus === 'pending' ? (
                  <span className="flex items-center gap-1 text-warning">
                    <AlertCircle className="h-3.5 w-3.5 text-warning" />
                    Hồ sơ xác minh đang chờ duyệt
                  </span>
                ) : kycStatus === 'rejected' ? (
                  <span className="flex items-center gap-1 text-danger">
                    <AlertCircle className="h-3.5 w-3.5 text-danger" />
                    Hồ sơ KYC cần gửi lại
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-warning">
                    <AlertCircle className="h-3.5 w-3.5 text-warning" />
                    Chưa xác minh KYC
                  </span>
                )}
              </Badge>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowEditModal(true)}
              aria-label="Sửa hồ sơ cá nhân"
              className="min-h-11 rounded-full px-4 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Edit3 className="h-4 w-4 shrink-0" />
              Sửa hồ sơ
            </Button>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted font-body">
              <p>
                Email: <span className="text-fg font-medium">{userEmail}</span>
              </p>
              {userPhone && (
                <p>
                  SĐT: <span className="text-fg font-medium">{userPhone}</span>
                </p>
              )}
            </div>
            {isKycVerified ? (
              <div className="flex items-center gap-1.5 font-body text-xs text-muted">
                <span>
                  CCCD: {maskIdNumber(kycForm.cccdNumber) ?? 'Đã xác thực'}
                </span>
                <Badge
                  variant="outline"
                  className="text-[11px] font-medium py-0.5 bg-success-soft text-success border-success/20"
                >
                  Đã xác thực dữ liệu
                </Badge>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowKycModal(true)}
                className="inline-flex items-center gap-1 text-primary font-bold text-xs hover:underline cursor-pointer group"
              >
                <span>Yêu cầu xác minh danh tính CCCD ngay</span>
              </button>
            )}
          </div>
        </div>

        {/* Wallet Connection Status */}
        <div className="shrink-0 relative z-10">
          <LandlordHeaderWallet
            onManage={() => profile.setActiveTab('wallet')}
          />
        </div>
      </Card>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <ProfileEditForm
          initialFullName={userInfo?.name || ''}
          initialPhone={userInfo?.phone || ''}
          onClose={() => setShowEditModal(false)}
          onSuccess={updated => {
            setUserInfo(prev => ({
              ...(prev ?? {}),
              name: updated.fullName,
              ...(updated.phone !== undefined ? { phone: updated.phone } : {}),
            }))
          }}
        />
      )}
    </>
  )
}
