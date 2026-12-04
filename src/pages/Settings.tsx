import { useEffect, useRef, useState } from 'react'
import { useForm, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { AgeGroup, AppRole, PositionGroup } from '../db/types'
import { profileSchema, type ProfileFormValues } from '../lib/schemas'
import { saveProfile } from '../lib/repo'
import { Button, Card, CardHeader, Input, Label, PageHeader, Select } from '../components/ui'
import { downloadBackup, downloadCsvBackup, restoreBackup } from '../lib/backup'
import { createSampleData } from '../lib/sampleData'
import { readFileAsText } from '../lib/utils'
import { generatePlayerCode } from '../lib/share'
import { TeamServerCard } from '../components/TeamServerCard'

export function SettingsPage() {
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [message, setMessage] = useState<string | null>(null)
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
      role: profile?.role ?? 'player',
      ageGroup: profile?.ageGroup,
      positionGroup: profile?.positionGroup,
      shareWellness: profile?.shareWellness ?? false,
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
        role: profile.role ?? 'player',
        ageGroup: profile.ageGroup,
        positionGroup: profile.positionGroup,
        shareWellness: profile.shareWellness ?? false,
      })
    }
  }, [profile, reset])

  const submitProfile: SubmitHandler<ProfileFormValues> = async (values) => {
    await saveProfile(
      {
        key: 'me',
        name: values.name.trim(),
        position: values.position.trim(),
        team: values.team?.trim() ?? '',
        foot: values.foot?.trim() || undefined,
        weeklyTargetMinutes: Number(values.weeklyTargetMinutes),
        weeklyTargetCount: Number(values.weeklyTargetCount),
        arousalMin: values.arousalMin,
        arousalMax: values.arousalMax,
        benchWeeklyMinutes: values.benchWeeklyMinutes,
        benchWeeklyLoad: values.benchWeeklyLoad,
        role: (values.role as AppRole | undefined) ?? 'player',
        ageGroup: values.ageGroup as AgeGroup | undefined,
        positionGroup: values.positionGroup as PositionGroup | undefined,
        shareWellness: Boolean(values.shareWellness),
        playerCode: profile?.playerCode ?? generatePlayerCode(),
        serverUrl: profile?.serverUrl,
        teamCode: profile?.teamCode,
        coachKey: profile?.coachKey,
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
      db.tables,
      async () => {
        await Promise.all(db.tables.map((table) => table.clear()))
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
              <Label htmlFor="role">사용자 유형</Label>
              <Select id="role" {...register('role')}>
                <option value="player">선수</option>
                <option value="coach">감독·코치·멘탈코치</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="name">닉네임</Label>
              <Input id="name" placeholder="실명 대신 별명 추천" {...register('name')} />
            </div>
            <div>
              <Label htmlFor="ageGroup">연령대</Label>
              <Select id="ageGroup" {...register('ageGroup')}>
                <option value="">선택</option>
                <option value="U12">U-12</option>
                <option value="U15">U-15</option>
                <option value="U18">U-18</option>
                <option value="adult">성인</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="positionGroup">포지션 그룹</Label>
              <Select id="positionGroup" {...register('positionGroup')}>
                <option value="">선택</option>
                <option value="GK">골키퍼</option>
                <option value="DF">수비수</option>
                <option value="MF">미드필더</option>
                <option value="FW">공격수</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="position">세부 포지션 (내 기기에만 저장)</Label>
              <Input id="position" placeholder="예) 왼쪽 윙어" {...register('position')} />
            </div>
            <div>
              <Label htmlFor="team">팀 (내 기기에만 저장, 선택)</Label>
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
              <Input id="benchWeeklyMinutes" type="number" min={0} placeholder="예) 453 (유럽 U15 아카데미)" {...register('benchWeeklyMinutes')} />
            </div>
            <div>
              <Label htmlFor="benchWeeklyLoad">비교 기준: 프로 주간 부하</Label>
              <Input id="benchWeeklyLoad" type="number" min={0} placeholder="예) 1991 (유럽 U15 아카데미)" {...register('benchWeeklyLoad')} />
            </div>
            <p className="sm:col-span-2 text-xs text-slate-500">
              각성도 존은 경기 전 나에게 맞는 긴장 수준이고, 비교 기준치는 그래프 참고선입니다. 출처가 있는 기준값은 ‘비교’ 메뉴에서 볼 수 있어요.
            </p>
            <label className="sm:col-span-2 flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              <input type="checkbox" className="mt-0.5 h-4 w-4" {...register('shareWellness')} />
              <span>
                코치에게 보내는 익명 요약에 <b>컨디션·멘탈 주간 평균</b>(1~5점)을 포함할게요. 끄면 훈련 시간·부하·회고율만 공유돼요.
              </span>
            </label>
            {profile?.playerCode ? (
              <p className="sm:col-span-2 text-xs text-slate-500">
                내 익명 코드: <b className="font-mono">{profile.playerCode}</b> · 팀 공유 파일에는 이름 대신 이 코드만 들어가요.
              </p>
            ) : null}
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

        <TeamServerCard profile={profile} />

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
              데이터는 이 기기(브라우저) 안에만 저장되고 인터넷 없이도 동작합니다. 서버로 전송되지 않으니 기기 변경 전에는 JSON 백업을 권장합니다.
            </p>
          </div>
        </Card>
      </div>

      {message ? <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div> : null}
    </div>
  )
}
