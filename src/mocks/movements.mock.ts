import { MachineMovement } from "../shared/types";

export const INITIAL_MOVEMENTS: MachineMovement[] = [
  {
    id: 'MOV-01',
    machineId: 'M-01',
    origin: 'Galpão GB Locações (Matriz)',
    destination: 'Residencial Jardim Imperial',
    originType: 'galpao',
    destinationType: 'projeto',
    projectId: 'PRJ-01',
    date: '2026-08-02',
    horimeter: 1850,
    operatorId: 'OP-01',
    responsibleUser: 'Eng. Gustavo Barreto',
    transportMethod: 'Prancha Pesada TransMáquinas',
    notes: 'Mobilização para nova fase de abertura de fundações.'
  },
  {
    id: 'MOV-02',
    machineId: 'M-07',
    origin: 'Residencial Jardim Imperial',
    destination: 'Oficina Central GB',
    originType: 'projeto',
    destinationType: 'oficina',
    projectId: 'PRJ-01',
    date: '2026-08-15',
    horimeter: 4890,
    operatorId: 'OP-08',
    responsibleUser: 'Márcio Nogueira',
    transportMethod: 'Caminhão Prancha Próprio',
    notes: 'Desmobilização preventiva após alarme de perda de pressão hidráulica.'
  },
  {
    id: 'MOV-03',
    machineId: 'M-05',
    origin: 'Loteamento Parque dos Ipês',
    destination: 'Galpão GB Locações (Matriz)',
    originType: 'terceiros',
    destinationType: 'galpao',
    date: '2026-08-08',
    horimeter: 1120,
    operatorId: 'OP-07',
    responsibleUser: 'Marcos Vinicius',
    transportMethod: 'Reboque Leve',
    notes: 'Retorno de locação avulsa sem avarias.'
  },
  {
    id: 'MOV-04',
    machineId: 'M-04',
    origin: 'Galpão GB Locações (Matriz)',
    destination: 'Terraplanagem Rodovia BR-135',
    originType: 'galpao',
    destinationType: 'projeto',
    projectId: 'PRJ-03',
    date: '2026-07-10',
    horimeter: 3420,
    operatorId: 'OP-04',
    responsibleUser: 'Eng. Gustavo Barreto',
    transportMethod: 'Prancha Especial',
    notes: 'Deslocamento interestadual para frente de serviço da rodovia.'
  },
  {
    id: 'MOV-05',
    machineId: 'M-02',
    origin: 'Galpão GB Locações (Matriz)',
    destination: 'Condomínio Vila Nova',
    originType: 'galpao',
    destinationType: 'projeto',
    projectId: 'PRJ-02',
    date: '2026-06-01',
    horimeter: 2100,
    operatorId: 'OP-02',
    responsibleUser: 'Marcos Vinicius',
    transportMethod: 'Prancha',
    notes: 'Alocação inicial de contrato.'
  }
];
