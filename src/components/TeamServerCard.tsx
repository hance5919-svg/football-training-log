import { useEffect, useState } from 'react'
import type { Profile } from '../db/types'
import { saveProfile } from '../lib/repo'
import { generatePlayerCode } from '../lib/share'
import { createTeam } from '../lib/sync'
import { Button, Card, CardHeader, Input, Label } from './ui'

/** 팀 공유 서버 연결: 서버 주소, 팀 코드, (코치) 팀 만들기·코치 키 */
export function TeamServerCard({ profile }: { profile?: Profile }) {
  const [serverUrl, setServerUrl] = useState(profile?.serverUrl ?? '')
  const [teamCode, setTeamCode] = useState(profile?.teamCode ?? '')
  const [coachKey, setCoachKey] = useState(profile?.coachKey ?? '')
  const [message, setMessage] = useState<string | null>(null)
  const isCoach = profile?.role === 'coach'

  useEffect(() => {
    setServerUrl(profile?.serverUrl ?? '')
    setTeamCode(profile?.teamCode ?? '')
    setCoachKey(profile?.coachKey ?? '')
  }, [profile?.serverUrl, profile?.teamCode, profile?.coachKey])

  if (!profile) {
    return (
      <Card>
        <CardHeader title="팀 공유 서버" />
        <p className="p-4 text-sm text-slate-500">먼저 선수 프로필을 저장해 주세요.</p>
      </Card>
    )
  }

  const save = async (patch: Partial<Profile>) => {
    await saveProfile(
      {
        ...profile,
        serverUrl: serverUrl.trim() || undefined,
        teamCode: teamCode.trim().toUpperCase() || undefined,
        coachKey: coachKey.trim() || undefined,
        playerCode: profile.playerCode ?? generatePlayerCode(),
        ...patch,
      },
      profile,
    )
  }

  const create = async () => {
    try {
      const created = await createTeam({ serverUrl })
      setTeamCode(created.teamCode)
      setCoachKey(created.coachKey)
      await save({ teamCode: created.teamCode, coachKey: created.coachKey })
      setMessage(`팀을 만들었어요. 선수들에게 팀 코드 ${created.teamCode} 를 알려 주세요. 코치 키는 다른 사람에게 보여 주지 마세요.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '팀을 만들지 못했어요.')
    }
  }

  return (
    <Card>
      <CardHeader title="🌐 팀 공유 서버" />
      <div className="space-y-4 p-4">
        <p className="text-xs text-slate-500">
          서버에는 익명 코드와 주간 숫자 요약만 올라가요. 서버 없이도 성장 → 비교, 코치 화면의 파일 공유는 계속 쓸 수 있어요.
        </p>
        <div>
          <Label htmlFor="serverUrl">서버 주소</Label>
          <Input id="serverUrl" placeholder="비우면 이 앱과 같은 주소 (예: https://test-server.example)" value={serverUrl} onChange={(event) => setServerUrl(event.target.value)} />
        </div>
        <div>
          <Label htmlFor="teamCode">팀 코드</Label>
          <Input id="teamCode" placeholder="예) T-AB12CD (코치에게 받기)" value={teamCode} onChange={(event) => setTeamCode(event.target.value)} />
        </div>
        {isCoach ? (
          <div>
            <Label htmlFor="coachKey">코치 키 (이 기기에만 저장)</Label>
            <Input id="coachKey" type="password" autoComplete="off" value={coachKey} onChange={(event) => setCoachKey(event.target.value)} />
            <p className="mt-1 text-xs text-slate-500">다른 기기에서 코치 모드를 쓰려면 이 키를 직접 옮겨 적어야 해요. 잃어버리면 새 팀을 만들어야 해요.</p>
          </div>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          {isCoach ? (
            <Button variant="secondary" onClick={() => void create()}>
              새 팀 만들기
            </Button>
          ) : null}
          <Button
            onClick={() =>
              void save({}).then(() => setMessage('연결 정보를 저장했어요.'))
            }
          >
            저장
          </Button>
        </div>
        {message ? <p className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p> : null}
      </div>
    </Card>
  )
}
