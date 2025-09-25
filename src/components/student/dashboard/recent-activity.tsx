import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { RecentActivity as RecentActivityType } from '@/lib/types';
import { Badge } from "@/components/ui/badge";

interface RecentActivityProps {
  data: RecentActivityType[];
}

export function RecentActivity({ data }: RecentActivityProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Activity</TableHead>
          <TableHead className="text-right">Duration</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((activity) => (
          <TableRow key={activity.id}>
            <TableCell className="font-medium">{activity.date}</TableCell>
            <TableCell>{activity.description}</TableCell>
            <TableCell className="text-right">
                <Badge variant="outline">{activity.duration} hrs</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
