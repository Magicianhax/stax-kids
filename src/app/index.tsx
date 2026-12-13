import { HomeScreen } from '@/features/family/home-screen'
import { useActiveChild } from '@/features/family/family-store'
import { SetupScreen } from '@/features/family/setup-screen'

export default function Index() {
  const child = useActiveChild()
  return child ? <HomeScreen child={child} /> : <SetupScreen />
}
