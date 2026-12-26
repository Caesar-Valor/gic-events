import type {Role} from '../../shared/panel-types';
import type {SharedEnv} from '../../shared/environment';

export interface PanelEnv extends SharedEnv {
	ASSETS: Fetcher;
	/** Zero Trust team and AUD of the application «Panel de GIC». Empty = 403 to everything. */
	TEAM_DOMAIN?: string;
	POLICY_AUD?: string;
	/** Local only: who is using the panel on your PC. */
	CORREO_LOCAL?: string;
}
export type App = {Bindings: PanelEnv; Variables: {correo: string; rol: Role}};
