import * as React from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { ApartmentFormValues } from '../model/types'
import { useLocationCascade } from '../model/use-location-cascade'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { MapPin, Folder } from 'lucide-react'

interface LocationStepProps {
  form: UseFormReturn<ApartmentFormValues, unknown, ApartmentFormValues>
}

export function LocationStep({ form }: LocationStepProps): React.ReactElement {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form

  const city = watch('city')
  const ward = watch('ward')
  const street = watch('street')
  const address = watch('address')

  // Use custom hook to load Vietnamese administrative divisions & handle cascading auto-fill
  const { cities, wards } = useLocationCascade({
    city,
    setValue,
  })

  const mockStreets: string[] = []

  // Auto-fill address field
  React.useEffect(() => {
    const parts = [street, ward, city].filter(Boolean)
    setValue('address', parts.join(', '), { shouldValidate: true })
  }, [city, ward, street, setValue])

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <MapPin className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold text-fg">Địa chỉ & Vị trí</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tỉnh/Thành phố */}
        <div className="space-y-2">
          <Label htmlFor="city">Tỉnh / Thành phố *</Label>
          <Select
            value={city}
            onValueChange={val => {
              setValue('city', val, { shouldValidate: true })
              setValue('district', '')
              setValue('ward', '')
              setValue('street', '')
            }}
          >
            <SelectTrigger
              id="city"
              className={`bg-background/50 backdrop-blur-sm ${
                errors.city ? 'border-destructive' : 'border-border'
              }`}
            >
              <SelectValue placeholder="Chọn Tỉnh / Thành phố" />
            </SelectTrigger>
            <SelectContent>
              {cities.map(c => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.city ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.city.message || 'Vui lòng chọn Tỉnh/Thành phố'}
            </p>
          ) : null}
        </div>

        {/* Phường/Xã */}
        <div className="space-y-2">
          <Label htmlFor="ward">Phường / Xã *</Label>
          <Select
            value={ward}
            disabled={!city}
            onValueChange={val =>
              setValue('ward', val, { shouldValidate: true })
            }
          >
            <SelectTrigger
              id="ward"
              className={`bg-background/50 backdrop-blur-sm ${
                errors.ward ? 'border-destructive' : 'border-border'
              }`}
            >
              <SelectValue
                placeholder={
                  city ? 'Chọn Phường / Xã' : 'Vui lòng chọn Tỉnh/Thành trước'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {wards.map(w => (
                <SelectItem key={w} value={w}>
                  {w}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.ward ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.ward.message || 'Vui lòng chọn Phường/Xã'}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tên đường */}
        <div className="space-y-2">
          <Label htmlFor="street">Đường / Phố *</Label>
          <Input
            id="street"
            placeholder="Nhập tên đường, số nhà..."
            className={`bg-background/50 backdrop-blur-sm ${
              errors.street ? 'border-destructive' : 'border-border'
            }`}
            list="streets-list"
            {...register('street', { required: true })}
          />
          {errors.street ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.street.message || 'Vui lòng nhập Tên đường/phố'}
            </p>
          ) : null}
          <datalist id="streets-list">
            {mockStreets.map(s => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>

        {/* Địa chỉ hiển thị */}
        <div className="space-y-2">
          <Label htmlFor="address">
            Địa chỉ hiển thị chi tiết (Tự động cập nhật)
          </Label>
          <Input
            id="address"
            placeholder="Số nhà, Tên đường, Phường/Xã, Tỉnh/Thành phố"
            disabled
            className="bg-muted border-border cursor-not-allowed"
            value={address}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dự án */}
        <div className="space-y-2">
          <Label htmlFor="projectName" className="flex items-center gap-1.5">
            <Folder className="h-4 w-4 text-muted-foreground" />
            Dự án / Khu đô thị (Không bắt buộc)
          </Label>
          <Input
            id="projectName"
            placeholder="Nhập tên dự án / khu đô thị..."
            className="bg-background/50 backdrop-blur-sm border-border"
            autoComplete="off"
            {...register('projectName')}
          />
        </div>
      </div>
    </div>
  )
}
