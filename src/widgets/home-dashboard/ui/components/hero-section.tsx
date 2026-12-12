'use client'

import * as React from 'react'
import Image from 'next/image'
import { HeroQuickSearchBar } from './hero-quick-search-bar'

export function HeroSection(): React.ReactElement {
  return (
    <section className="relative z-30 flex min-h-[90vh] items-center justify-center pb-32 pt-24 sm:pb-28 sm:pt-32 shadow-[0_24px_50px_-10px_rgba(43,33,30,0.16)] border-b border-white/5">
      {/* Parallax / Animated Background Frame with isolated rounded clip */}
      <div className="absolute inset-0 z-0 overflow-hidden rounded-b-[40px]">
        <Image
          src="/c10c12b6-901f-4f31-ba98-50fd2e28df00.png"
          alt="TH-PropTech Hero Background"
          fill
          priority
          className="object-cover brightness-[0.55] saturate-[0.85] transition-transform duration-1000"
        />
        {/* Warm brown gradient overlays from prototype */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2b211e]/82 via-[#2b211e]/60 to-[#2b211e]/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#2b211e]/20 to-[#2b211e]/30" />
      </div>

      {/* Hero Content Inner */}
      <div className="relative z-30 mx-auto w-full max-w-6xl px-6 md:px-10">
        <div className="space-y-6 text-white animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="max-w-3xl space-y-6">
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-white/90 bg-white/10 backdrop-blur-md px-3 sm:px-3.5 py-1 rounded-full border border-white/20 inline-block">
              Nền tảng thuê căn hộ minh bạch &amp; bảo{'\u00A0'}mật
            </span>
            <h1 className="font-display text-4xl font-bold leading-[1.02] tracking-tight sm:text-5xl md:text-[62px] text-white">
              Tìm căn hộ phù hợp,
              <br />
              minh bạch từng bước.
            </h1>
            <p className="max-w-xl font-body text-base md:text-lg text-white/85 leading-relaxed">
              TH-PropTech giúp khách thuê lọc căn hộ, đặt lịch xem, theo dõi đặt
              cọc, hợp đồng và thanh toán trong một luồng vận hành rõ trạng
              thái.
            </p>
          </div>

          {/* Quick Search Console with Keyword, Location, Price, Bedroom & Popular Suggestions */}
          <div className="pt-2 max-w-5xl">
            <HeroQuickSearchBar />
          </div>
        </div>
      </div>
    </section>
  )
}
