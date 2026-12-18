import { Component, OnInit } from '@angular/core';
import { Toilet } from '../../models/toilet.model';
import { AgentService } from '../../services/agent.service';
import { SearchStateService } from '../../services/search-state.service';

/** Enveloppe d'un outil au format OpenAI Function Calling. */
export interface AgentTool {
  type: string;
  function: {
    name: string;
    description: string;
    parameters?: Record<string, unknown>;
  };
}

/**
 * Écran « Assistant » : présente le registre des outils agentiques exposés par
 * le backend (`GET /api/agent/tools`) et les derniers équipements trouvés par
 * l'agent.
 *
 * Le registre est lu depuis l'API : le frontend ne duplique jamais la
 * définition des outils, conformément au principe du modèle de données unique.
 */
@Component({
  selector: 'wc-assistant-screen',
  standalone: true,
  templateUrl: './assistant-screen.html',
  styleUrl: './assistant-screen.css'
})
export class AssistantScreenComponent implements OnInit {
  tools: AgentTool[] = [];

  constructor(
    private agentService: AgentService,
    private state: SearchStateService
  ) {}

  ngOnInit(): void {
    this.loadTools();
  }

  /** Charge le registre des outils depuis le backend. */
  loadTools(): void {
    this.agentService.getTools().subscribe(
      tools => {
        this.tools = (tools as AgentTool[]).filter(tool => tool?.function?.name);
        this.state.notice = `${this.tools.length} outil(s) agentique(s) exposé(s) par le backend.`;
      },
      error => {
        this.state.error = "Registre d'outils agentiques indisponible.";
        console.error('Failed to load the agent tool registry', error);
      }
    );
  }

  /** Derniers équipements obtenus par l'agent ou par la recherche. */
  get toilets(): Toilet[] {
    return this.state.toilets;
  }

  /** Sélectionne un équipement : la carte partagée le met en avant. */
  select(toilet: Toilet): void {
    this.state.select(toilet);
  }
}
