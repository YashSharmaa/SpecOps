'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface UsageAnalyticsProps {
  organizationId: string;
  usageData: Array<{
    agent_type: string;
    tokens_used: number;
    cost_usd: number;
    created_at: string;
  }>;
}

export function UsageAnalytics({ usageData }: UsageAnalyticsProps) {
  const stats = useMemo(() => {
    const totalTokens = usageData.reduce((sum, item) => sum + (item.tokens_used || 0), 0);
    const totalCost = usageData.reduce((sum, item) => sum + (item.cost_usd || 0), 0);
    const totalGenerations = usageData.length;

    // Group by agent type
    const byAgent = usageData.reduce((acc, item) => {
      if (!acc[item.agent_type]) {
        acc[item.agent_type] = {
          count: 0,
          tokens: 0,
          cost: 0,
        };
      }
      acc[item.agent_type].count++;
      acc[item.agent_type].tokens += item.tokens_used || 0;
      acc[item.agent_type].cost += item.cost_usd || 0;
      return acc;
    }, {} as Record<string, { count: number; tokens: number; cost: number }>);

    // Group by day for chart
    const byDay = usageData.reduce((acc, item) => {
      const day = new Date(item.created_at).toISOString().split('T')[0];
      if (!acc[day]) {
        acc[day] = { count: 0, tokens: 0, cost: 0 };
      }
      acc[day].count++;
      acc[day].tokens += item.tokens_used || 0;
      acc[day].cost += item.cost_usd || 0;
      return acc;
    }, {} as Record<string, { count: number; tokens: number; cost: number }>);

    return {
      totalTokens,
      totalCost,
      totalGenerations,
      byAgent,
      byDay,
    };
  }, [usageData]);

  return (
    <div>
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Generations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.totalGenerations}</p>
            <p className="text-xs text-gray-500 mt-1">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">
              Tokens Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {(stats.totalTokens / 1000).toFixed(1)}K
            </p>
            <p className="text-xs text-gray-500 mt-1">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">
              Estimated Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">${stats.totalCost.toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Usage by Agent */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Usage by Agent Type</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.entries(stats.byAgent)
              .sort(([, a], [, b]) => b.count - a.count)
              .map(([agentType, data]) => (
                <div
                  key={agentType}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="font-medium text-sm capitalize">
                      {agentType.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div>
                      <span className="text-gray-600">Calls:</span>{' '}
                      <span className="font-semibold">{data.count}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Tokens:</span>{' '}
                      <span className="font-semibold">
                        {(data.tokens / 1000).toFixed(1)}K
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Cost:</span>{' '}
                      <span className="font-semibold">${data.cost.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Daily Usage */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Usage (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Object.entries(stats.byDay)
              .sort(([a], [b]) => b.localeCompare(a))
              .slice(0, 10)
              .map(([day, data]) => (
                <div
                  key={day}
                  className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
                >
                  <span className="text-sm text-gray-600">{day}</span>
                  <div className="flex items-center gap-4 text-sm">
                    <Badge variant="outline">{data.count} calls</Badge>
                    <Badge variant="outline">
                      {(data.tokens / 1000).toFixed(1)}K tokens
                    </Badge>
                    <Badge variant="outline">${data.cost.toFixed(2)}</Badge>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
