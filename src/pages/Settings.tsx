import { useEffect, useRef, useState } from 'react'
import { useForm, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { profileSchema, type ProfileFormValues } from '../lib/schemas'
import { saveProfile } from '../lib/repo'
import { Button, Card, CardHeader, Input, Label, PageHeader, Select } from '../components/ui'
import { downloadBackup, downloadCsvBackup, restoreBackup } from '../lib/backup'
import { createSampleData } from '../lib/sampleData'
import { applyTheme, getStoredThemeId, THEME_PALETTES, type ThemeId } from '../lib/theme'
import { readFileAsText } from '../lib/utils'

export function SettingsPage() {
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(() => getStoredThemeId())
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema) as unknown as Resolver<ProfileFormValues>,
    defaultValues: {
      name: profile?.name ?? '',
      position: profile?.position ?? '',
      team: profile?.team ?? '',
      foot: profile?.foot ?? '',
      weeklyTargetMinutes: profile?.weeklyTargetMinutes ?? 0,
      weeklyTargetCount: profile?.weeklyTargetCount ?? 0,
      arousalMin: profile?.arousalMin,
      arousalMax: profile?.arousalMax,
      benchWeeklyMinutes: profile?.benchWeeklyMinutes,
      benchWeeklyLoad: profile?.benchWeeklyLoad,
    },
  })

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name,
        position: profile.position,
        team: profile.team,
        foot: profile.foot ?? '',
        weeklyTargetMinutes: profile.weeklyTargetMinutes,
        weeklyTargetCount: profile.weeklyTargetCount,
        arousalMin: profile.arousalMin,
        arousalMax: profile.arousalMax,
        benchWeeklyMinutes: profile.benchWeeklyMinutes,
        benchWeeklyLoad: profile.benchWeeklyLoad,
      })
      if (profile.theme) {
        setSelectedTheme(profile.theme)
      }
    }
  }, [profile, reset])

  const handleThemeChange = async (themeId: ThemeId) => {
    setSelectedTheme(themeId)
    applyTheme(themeId)
    if (profile) {
      await db.profile.update('me', { theme: themeId, updatedAt: Date.now() })
    }
    setMessage('테마 칼라를 변경했습니다.')
  }

  const submitProfile: SubmitHandler<ProfileFormValues> = async (values) => {
    await saveProfile(
      {
        key: 'me',
        name: values.name.trim(),
        position: values.position.trim(),
        team: values.team.trim(),
        foot: values.foot?.trim() || undefined,
        weeklyTargetMinutes: Number(values.weeklyTargetMinutes),
        weeklyTargetCount: Number(values.weeklyTargetCount),
        arousalMin: values.arousalMin,
        arousalMax: values.arousalMax,
        benchWeeklyMinutes: values.benchWeeklyMinutes,
        benchWeeklyLoad: values.benchWeeklyLoad,
        theme: selectedTheme,
      },
      profile,
    )
    setMessage('프로필과 주간 목표를 저장했습니다.')
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const raw = await readFileAsText(file)
      await restoreBackup(raw)
      setMessage('백업을 복원했습니다.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '복원에 실패했습니다.')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSample = async () => {
    if (!window.confirm('샘플 기록을 추가하시겠습니까?')) return
    await createSampleData()
    setMessage('샘플 기록을 추가했습니다.')
  }

  const handleReset = async () => {
    if (!window.confirm('모든 기록과 설정을 삭제할까요? 이 작업은 되돌릴 수 없습니다.')) return
    await db.transaction(
      'rw',
      [db.profile, db.logs, db.tacticNotes, db.mindsetRoutines, db.weeklyReviews],
      async () => {
        await Promise.all([
          db.profile.clear(),
          db.logs.clear(),
          db.tacticNotes.clear(),
          db.mindsetRoutines.clear(),
          db.weeklyReviews.clear(),
        ])
      },
    )
    setMessage('모든 데이터를 초기화했습니다.')
  }

  return (
    <div>
      <PageHeader title="설정" description="선수 정보와 데이터 관리를 할 수 있습니다." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="선수 프로필" />
          <form onSubmit={(event) => void handleSubmit(submitProfile)(event)} className="grid gap-4 p-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">이름</Label>
              <Input id="name" {...register('name')} />
            </div>
            <div>
              <Label htmlFor="position">포지션</Label>
              <Input id="position" {...register('position')} />
            </div>
            <div>
              <Label htmlFor="team">팀/학교</Label>
              <Input id="team" {...register('team')} />
            </div>
            <div>
              <Label htmlFor="foot">주발</Label>
              <Select id="foot" {...register('foot')}>
                <option value="">선택</option>
                <option value="right">오른발</option>
                <option value="left">왼발</option>
                <option value="both">양발</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="weeklyTargetMinutes">주간 훈련 시간 목표(분)</Label>
              <Input id="weeklyTargetMinutes" type="number" min={0} {...register('weeklyTargetMinutes')} />
            </div>
            <div>
              <Label htmlFor="weeklyTargetCount">주간 훈련 횟수 목표</Label>
              <Input id="weeklyTargetCount" type="number" min={0} {...register('weeklyTargetCount')} />
            </div>
            <div>
              <Label htmlFor="arousalMin">각성도 존 최소(1~5)</Label>
              <Input id="arousalMin" type="number" min={1} max={5} placeholder="예) 3" {...register('arousalMin')} />
            </div>
            <div>
              <Label htmlFor="arousalMax">각성도 존 최대(1~5)</Label>
              <Input id="arousalMax" type="number" min={1} max={5} placeholder="예) 4" {...register('arousalMax')} />
            </div>
            <div>
              <Label htmlFor="benchWeeklyMinutes">비교 기준: 프로 주간 훈련 시간(분)</Label>
              <Input id="benchWeeklyMinutes" type="number" min={0} placeholder="예) 1200" {...register('benchWeeklyMinutes')} />
            </div>
            <div>
              <Label htmlFor="benchWeeklyLoad">비교 기준: 프로 주간 부하</Label>
              <Input id="benchWeeklyLoad" type="number" min={0} placeholder="예) 6000" {...register('benchWeeklyLoad')} />
            </div>
            <p className="sm:col-span-2 text-xs text-slate-500">
              각성도 존은 경기 전 나에게 맞는 긴장 수준이고, 비교 기준치는 공개 자료 기반의 대략적인 참고치입니다. 그래프의 참고선으로 사용되며 언제든 수정할 수 있습니다.
            </p>
            {errors.name || errors.position || errors.team ? (
              <div className="sm:col-span-2 text-sm text-red-600">
                {errors.name?.message ?? errors.position?.message ?? errors.team?.message}
              </div>
            ) : null}
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '저장 중...' : '저장'}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader title="데이터 관리" />
          <div className="space-y-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button onClick={() => void downloadBackup()}>JSON 백업</Button>
              <Button variant="secondary" onClick={() => void downloadCsvBackup()}>
                CSV 내보내기
              </Button>
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                JSON 복원
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(event) => void handleImport(event)}
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button variant="secondary" onClick={() => void handleSample()}>
                샘플 데이터 생성
              </Button>
              <Button variant="danger" onClick={() => void handleReset()}>
                전체 초기화
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              데이터는 이 브라우저의 IndexedDB에 저장됩니다. 기기 변경 전에는 JSON 백업을 권장합니다.
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="테마 칼라" />
          <div className="space-y-3 p-4">
            <p className="text-xs text-slate-500">60% Main · 30% Second · 10% Accent 칼라 팔레트를 선택할 수 있습니다.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {THEME_PALETTES.map((palette) => {
              const active = selectedTheme === palette.id
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => void handleThemeChange(palette.id)}
                  className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors ${
                    active ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex h-6 w-full overflow-hidden rounded-lg border border-slate-200">
                    <span className="h-full" style={{ width: '60%', backgroundColor: palette.main }} />
                    <span className="h-full" style={{ width: '30%', backgroundColor: palette.second }} />
                    <span className="h-full" style={{ width: '10%', backgroundColor: palette.loud }} />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-slate-900">{palette.name}</span>
                    {active ? <span className="text-xs font-semibold text-emerald-700">적용됨</span> : null}
                  </div>
                  <div className="text-[11px] leading-relaxed text-slate-500">
                    <div>60% Main: {palette.mainName} ({palette.main})</div>
                    <div>30% Second: {palette.secondName} ({palette.second})</div>
                    <div>10% Accent: {palette.loudName} ({palette.loud})</div>
                  </div>
                </button>
              )
            })}
            </div>
          </div>
        </Card>
      </div>

      {message ? <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div> : null}
    </div>
  )
}
