import { Link } from 'react-router-dom'
import { Button, EmptyState } from '../components/ui'

export function NotFoundPage() {
  return (
    <EmptyState
      title="페이지를 찾을 수 없습니다."
      description="주소를 다시 확인하거나 대시보드로 이동하세요."
      action={
        <Link to="/">
          <Button>대시보드로 이동</Button>
        </Link>
      }
    />
  )
}
