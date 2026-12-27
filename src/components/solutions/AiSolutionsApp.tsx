import { useEffect, useState } from 'react';
import { fetchAiStatus } from '../../lib/recordsStore';
import type { AiModuleId } from '../../utils/aiSolutionsLogic';
import { AiSolutionsLayout } from './AiSolutionsLayout';
import { AiSolutionsOverview } from './AiSolutionsOverview';
import { FuelLossModule } from './modules/FuelLossModule';
import { InventoryModule } from './modules/InventoryModule';
import { SalesForecastModule } from './modules/SalesForecastModule';
import { EmployeeShiftsModule } from './modules/EmployeeShiftsModule';
import { CashManagementModule } from './modules/CashManagementModule';
import { QueuePredictionModule } from './modules/QueuePredictionModule';
import { MaintenanceModule } from './modules/MaintenanceModule';
import { FuelQualityModule } from './modules/FuelQualityModule';
import { BusinessReportsModule } from './modules/BusinessReportsModule';
import { FireSafetyModule } from './modules/FireSafetyModule';

interface AiSolutionsAppProps {
  activeModule: AiModuleId | 'overview';
  onSelectModule: (target: AiModuleId | 'overview') => void;
  onBackHome: () => void;
}

export function AiSolutionsApp({
  activeModule,
  onSelectModule,
  onBackHome,
}: AiSolutionsAppProps) {
  const [dashboardRole, setDashboardRole] = useState<'owner' | 'manager'>('owner');
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAiStatus().then((status) => {
      if (active) {
        setGeminiConfigured(status.geminiConfigured);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const renderModule = () => {
    switch (activeModule) {
      case 'fuel-loss-detection':
        return <FuelLossModule geminiConfigured={geminiConfigured} />;
      case 'smart-fuel-inventory':
        return <InventoryModule geminiConfigured={geminiConfigured} />;
      case 'ai-sales-forecasting':
        return <SalesForecastModule geminiConfigured={geminiConfigured} />;
      case 'employee-shifts':
        return <EmployeeShiftsModule />;
      case 'cash-management':
        return <CashManagementModule geminiConfigured={geminiConfigured} />;
      case 'ai-queue-prediction':
        return <QueuePredictionModule geminiConfigured={geminiConfigured} />;
      case 'predictive-maintenance':
        return <MaintenanceModule geminiConfigured={geminiConfigured} />;
      case 'fuel-quality':
        return <FuelQualityModule geminiConfigured={geminiConfigured} />;
      case 'ai-business-reports':
        return <BusinessReportsModule geminiConfigured={geminiConfigured} />;
      case 'fire-safety':
        return <FireSafetyModule />;
      default:
        return (
          <AiSolutionsOverview
            dashboardRole={dashboardRole}
            onOpenModule={(id) => onSelectModule(id)}
          />
        );
    }
  };

  return (
    <AiSolutionsLayout
      activeModule={activeModule}
      dashboardRole={dashboardRole}
      geminiConfigured={geminiConfigured}
      onDashboardRoleChange={setDashboardRole}
      onSelectModule={onSelectModule}
      onBackHome={onBackHome}
    >
      {renderModule()}
    </AiSolutionsLayout>
  );
}
