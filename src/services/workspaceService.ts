import { ResearchProject, SavedProjectItem } from '../types';

const STORAGE_KEY = 'jeonseung_research_projects_v1';

export const INITIAL_BENCHMARK_PROJECTS: ResearchProject[] = [
  {
    id: 'project-crispr-cas9',
    name: 'CRISPR-Cas9 Precision & Chromatin Dynamics',
    description: 'Cross-investigation of in vitro catalytic cleavage kinetics versus eukaryotic chromatin off-target indel rates.',
    createdAt: '2026-10-10T10:00:00Z',
    updatedAt: '2026-10-12T16:30:00Z',
    color: '#B65F48',
    paperIds: ['paper-crispr-cas9', 'paper-cas9-human'],
    notes: 'Key question for lab meeting: How does nucleosome density throttle Cas9 search velocity in primary human cells?',
    savedItems: [
      {
        id: 'item-note-1',
        type: 'note',
        title: 'Experimental Protocol Note: Guide RNA Design',
        createdAt: '2026-10-11T14:20:00Z',
        data: {
          content: 'Ensure 5\'-NGG PAM positioning is verified in Sanger traces. In eukaryotic loci, run GUIDE-seq to audit off-target mismatch tolerance.',
        },
        notes: 'Priority protocol caveat noted from Cong et al.'
      },
      {
        id: 'item-comp-1',
        type: 'comparison',
        title: 'Jinek 2012 vs Cong 2013: Cleavage Specificity Divergence',
        createdAt: '2026-10-12T11:00:00Z',
        data: {
          papersCompared: ['paper-crispr-cas9', 'paper-cas9-human'],
          summary: 'Cell-free plasmid system showed zero tolerance for PAM mutation, whereas human cell chromatin models exhibited 5.6-25% indel efficiencies even with distal guide mismatches.',
        },
        notes: 'Use this comparison for thesis introduction.'
      }
    ]
  },
  {
    id: 'project-structural-bio',
    name: 'AI Structural Biology & Target Validation',
    description: 'Evaluation of AlphaFold-2 monomeric atomic accuracy and current boundaries in multi-state allostery.',
    createdAt: '2026-10-09T08:00:00Z',
    updatedAt: '2026-10-11T09:15:00Z',
    color: '#263F50',
    paperIds: ['paper-alphafold-2'],
    notes: 'Static monomer GDT score is 92.4; downstream molecular dynamics or ligand docking is required for active-state transitions.',
    savedItems: [
      {
        id: 'item-brief-1',
        type: 'research_brief',
        title: 'AlphaFold-2 CASP14 Breakthrough Brief',
        createdAt: '2026-10-10T15:40:00Z',
        data: {
          briefId: 'brief-alphafold',
          topic: 'Computational Structural Biology',
          headline: 'Atomic-accuracy backbone prediction achieved via Evoformer and Equivariant IPA.',
        },
      }
    ]
  },
  {
    id: 'project-animal-cell-webinar',
    name: 'Animal Cell Engineering Symposium & Webinar Workspace',
    description: 'Symposium research workspace on mammalian cell factory optimization, 3D biofabricated tissue scaffolds, and translational CAR-T manufacturing.',
    createdAt: '2026-10-18T09:00:00Z',
    updatedAt: '2026-10-19T01:15:00Z',
    color: '#345E53',
    paperIds: ['paper-cho-cell-engineering', 'paper-cart-exhaustion-engineering', 'paper-3d-bioprinted-scaffold', 'paper-hipsc-differentiation'],
    notes: 'Key themes from cell engineering webinar discussions:\n1. Overcoming metabolic bottleneck (lactate) in perfusion CHO cell cultures to maintain high glycosylation fidelity.\n2. Engineering cell-intrinsic resistance to T-cell exhaustion in human CAR-T therapies using multiplex CRISPR editing.\n3. Solving 200 µm diffusion barrier in 3D tissue engineering using stereolithographic perfusable vascular lumens.\n4. Scalable suspension bioreactors for human iPSC directed differentiation under xenofree defined conditions.',
    savedItems: [
      {
        id: 'item-webinar-session-1',
        type: 'note',
        title: 'Webinar Session 1 Notes: Mammalian Cell Factories & Bioprocessing',
        createdAt: '2026-10-18T10:30:00Z',
        data: {
          speakers: ['Bioprocess Engineering Panel'],
          topic: 'CHO Cell Line Engineering & Perfusion Process Control',
          takeaway: 'Disrupting FUT8 and LDHA eliminates peak lactate while generating 100% afucosylated mAbs with 50-fold higher ADCC. Crucial next question: long-term epigenetic stability over 120 generations in continuous perfusion.',
        },
        notes: 'Priority paper linked: Lee et al. (Biotechnology & Bioengineering 2023).'
      },
      {
        id: 'item-webinar-session-2',
        type: 'note',
        title: 'Webinar Session 2 Notes: Advanced 3D Scaffolds & Tissue Regeneration',
        createdAt: '2026-10-18T14:15:00Z',
        data: {
          speakers: ['Tissue Engineering & Biofabrication Panel'],
          topic: 'Vascular Hydrogel Biofabrication & Microfluidic Oxygen Transport',
          takeaway: 'Tidal fluidic perfusion in stereolithographic PEGDA/GelMA scaffolds sustains >92% primary hepatocyte viability and continuous albumin secretion across 4 mm thick tissue.',
        },
        notes: 'Priority paper linked: Grigoryan et al. (Science 2022).'
      },
      {
        id: 'item-webinar-gap-1',
        type: 'research_brief',
        title: 'Formulated Research Question: Spontaneous Capillary Sprouting in 3D Scaffolds',
        createdAt: '2026-10-19T00:45:00Z',
        data: {
          gapTitle: 'Microcapillary Anastomosis from Printed 150 µm Channels into Parenchymal GelMA',
          unaddressedQuestion: 'How can biochemical gradients of VEGF and Angiopoietin-1 be patterned into 3D hydrogels to stimulate true sub-20 µm microvascular angiogenesis?',
          suggestedApproach: 'Dual-photoinitiator multi-wavelength stereolithography to encapsulate VEGF slow-release nanospheres alongside printed HUVEC channels.'
        },
        notes: 'Potential grant proposal / Master’s thesis project direction.'
      }
    ]
  }
];

export function loadProjectsFromStorage(): ResearchProject[] {
  if (typeof window === 'undefined') return INITIAL_BENCHMARK_PROJECTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_BENCHMARK_PROJECTS));
      return INITIAL_BENCHMARK_PROJECTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return INITIAL_BENCHMARK_PROJECTS;
  } catch (err) {
    console.warn('Failed to parse projects from localStorage:', err);
    return INITIAL_BENCHMARK_PROJECTS;
  }
}

export function saveProjectsToStorage(projects: ResearchProject[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (err) {
    console.error('Failed to save projects to localStorage:', err);
  }
}

export function createNewProject(
  name: string,
  description: string = '',
  color: string = '#B65F48',
  initialPaperIds: string[] = []
): ResearchProject {
  const newProj: ResearchProject = {
    id: `project-${Date.now()}`,
    name: name.trim(),
    description: description.trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    color,
    paperIds: initialPaperIds,
    savedItems: [],
    notes: '',
  };

  const current = loadProjectsFromStorage();
  const updated = [newProj, ...current];
  saveProjectsToStorage(updated);
  return newProj;
}

export function updateProject(
  projectId: string,
  updates: Partial<Omit<ResearchProject, 'id' | 'createdAt'>>
): ResearchProject[] {
  const current = loadProjectsFromStorage();
  const updated = current.map(p => {
    if (p.id === projectId) {
      return {
        ...p,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
    }
    return p;
  });
  saveProjectsToStorage(updated);
  return updated;
}

export function deleteProject(projectId: string): ResearchProject[] {
  const current = loadProjectsFromStorage();
  const updated = current.filter(p => p.id !== projectId);
  saveProjectsToStorage(updated);
  return updated;
}

export function addItemToProject(
  projectId: string,
  item: Omit<SavedProjectItem, 'id' | 'createdAt'>
): { updatedProjects: ResearchProject[]; newItem: SavedProjectItem } {
  const newItem: SavedProjectItem = {
    id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    createdAt: new Date().toISOString(),
    ...item,
  };

  const current = loadProjectsFromStorage();
  const updatedProjects = current.map(p => {
    if (p.id === projectId) {
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        savedItems: [newItem, ...p.savedItems],
      };
    }
    return p;
  });

  saveProjectsToStorage(updatedProjects);
  return { updatedProjects, newItem };
}

export function removeItemFromProject(
  projectId: string,
  itemId: string
): ResearchProject[] {
  const current = loadProjectsFromStorage();
  const updated = current.map(p => {
    if (p.id === projectId) {
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        savedItems: p.savedItems.filter(i => i.id !== itemId),
      };
    }
    return p;
  });
  saveProjectsToStorage(updated);
  return updated;
}

export function togglePaperInProject(
  projectId: string,
  paperId: string
): ResearchProject[] {
  const current = loadProjectsFromStorage();
  const updated = current.map(p => {
    if (p.id === projectId) {
      const exists = p.paperIds.includes(paperId);
      const newPapers = exists 
        ? p.paperIds.filter(id => id !== paperId) 
        : [...p.paperIds, paperId];
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        paperIds: newPapers,
      };
    }
    return p;
  });
  saveProjectsToStorage(updated);
  return updated;
}
