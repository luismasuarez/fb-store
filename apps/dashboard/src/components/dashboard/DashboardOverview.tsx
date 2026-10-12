import StatsCards from "@/components/dashboard/StatsCards"
import QuickScrape from "@/components/quick-scrape/QuickScrape"
import RecentScrapes from "@/components/dashboard/RecentScrapes"
import AiProcessCard from "@/components/dashboard/AiProcessCard"
import { Activity, RefreshCw, Clock } from "@/lib/icon"

function SectionHeader({ icon: Icon, title }: { icon: React.FC<{ className?: string }>; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-3.5 w-3.5 text-primary" />
      </div>
      <h2 className="font-heading text-sm font-medium text-foreground/80">{title}</h2>
    </div>
  )
}

export default function DashboardOverview() {
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <SectionHeader icon={Activity} title="Workshop Pulse" />
        <StatsCards />
      </section>

      <section className="space-y-6">
        <SectionHeader icon={RefreshCw} title="Actions" />
        <div className="grid gap-6 lg:grid-cols-2">
          <QuickScrape />
          <AiProcessCard />
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader icon={Clock} title="Recent Activity" />
        <RecentScrapes />
      </section>
    </div>
  )
}
