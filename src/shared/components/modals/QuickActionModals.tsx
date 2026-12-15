import React from 'react';
import { useApp } from '@/context/AppContext';
import {
  NovaMaquinaModal,
  EditarMaquinaModal,
  AlterarStatusModal,
  ExcluirMaquinaModal,
  RegistrarHorimetroModal,
  MovimentarMaquinaModal,
  NovaManutencaoModal
} from '@/modules/fleet/components/modals';
import { 
  NovoProjetoModal,
  EditarProjetoModal,
  AlterarStatusProjetoModal,
  ExcluirProjetoModal
} from '@/modules/projects/components/modals';
import { NovaContaModal, RegistrarPagamentoModal, NovaRecorrenciaModal } from '@/modules/financial/components/modals';
import { 
  NovoOperadorModal, 
  EditarColaboradorModal,
  AlterarStatusColaboradorModal,
  ExcluirColaboradorModal
} from '@/modules/team/components/modals';
import { NovoDocumentoModal } from '@/modules/documents/components/modals';

import { motion, AnimatePresence } from 'motion/react';
import { modalBackdropVariants, modalContentVariants } from '@/shared/animations/motionVariants';

export const QuickActionModals: React.FC = () => {
  const { 
    activeModal, 
    closeModal, 
    modalData,
    machines,
    projects,
    team,
    maintenances,
    addMachine,
    updateMachine,
    updateMachineStatus,
    deleteMachine,
    addProject,
    updateProject,
    updateProjectStatus,
    deleteProject,
    addFinancialEntry,
    registerPayment,
    addRecurrence,
    updateRecurrence,
    registerHorimeter,
    moveMachine,
    addMaintenance,
    addTeamMember,
    updateTeamMember,
    updateTeamMemberStatus,
    deleteTeamMember,
    addDocument
  } = useApp();

  return (
    <AnimatePresence>
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          {/* Backdrop com Fade */}
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={closeModal}
            className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
          />

          {/* Modal Container com Scale 0.97 -> 1 e leve deslocamento vertical (250ms) */}
          <motion.div 
            id="quick-action-modal-container"
            variants={modalContentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-xl shadow-2xl border-t sm:border border-neutral-200 overflow-hidden my-0 sm:my-8 max-h-[92vh] flex flex-col relative z-10"
          >
        {activeModal === 'nova_maquina' && (
          <NovaMaquinaModal
            onClose={closeModal}
            onSubmit={addMachine}
            projects={projects}
            team={team}
          />
        )}
        {activeModal === 'editar_maquina' && modalData && (
          <EditarMaquinaModal
            machine={modalData}
            onClose={closeModal}
            onSubmit={updateMachine}
          />
        )}
        {activeModal === 'alterar_status_maquina' && modalData && (
          <AlterarStatusModal
            machine={modalData}
            onClose={closeModal}
            onSubmit={updateMachineStatus}
          />
        )}
        {activeModal === 'excluir_maquina' && modalData && (
          <ExcluirMaquinaModal
            machine={modalData}
            onClose={closeModal}
            onConfirm={deleteMachine}
          />
        )}
        {activeModal === 'novo_projeto' && (
          <NovoProjetoModal
            onClose={closeModal}
            onSubmit={addProject}
            machines={machines}
            team={team}
          />
        )}
        {activeModal === 'editar_projeto' && modalData && (
          <EditarProjetoModal
            project={modalData}
            onClose={closeModal}
            onSubmit={updateProject}
          />
        )}
        {activeModal === 'alterar_status_projeto' && modalData && (
          <AlterarStatusProjetoModal
            project={modalData}
            onClose={closeModal}
            onSubmit={updateProjectStatus}
          />
        )}
        {activeModal === 'excluir_projeto' && modalData && (
          <ExcluirProjetoModal
            project={modalData}
            onClose={closeModal}
            onConfirm={deleteProject}
          />
        )}
        {activeModal === 'nova_conta_pagar' && (
          <NovaContaModal
            type="despesa"
            onClose={closeModal}
            onSubmit={addFinancialEntry}
            projects={projects}
            machines={machines}
            initialData={modalData}
          />
        )}
        {activeModal === 'nova_conta_receber' && (
          <NovaContaModal
            type="receita"
            onClose={closeModal}
            onSubmit={addFinancialEntry}
            projects={projects}
            machines={machines}
            initialData={modalData}
          />
        )}
        {activeModal === 'registrar_pagamento' && (
          <RegistrarPagamentoModal
            onClose={closeModal}
            onSubmit={registerPayment}
            entry={modalData}
          />
        )}
        {activeModal === 'registrar_horimetro' && (
          <RegistrarHorimetroModal
            onClose={closeModal}
            onSubmit={registerHorimeter}
            machines={machines}
            team={team}
            defaultMachineId={modalData?.machineId}
          />
        )}
        {activeModal === 'movimentar_maquina' && (
          <MovimentarMaquinaModal
            onClose={closeModal}
            onSubmit={moveMachine}
            machines={machines}
            projects={projects}
            team={team}
            defaultMachineId={modalData?.machineId}
          />
        )}
        {activeModal === 'nova_manutencao' && (
          <NovaManutencaoModal
            onClose={closeModal}
            onSubmit={addMaintenance}
            machines={machines}
            projects={projects}
            defaultMachineId={modalData?.machineId}
          />
        )}
        {activeModal === 'nova_recorrencia' && (
          <NovaRecorrenciaModal
            onClose={closeModal}
            onSubmit={addRecurrence}
            initialType={modalData?.type || 'despesa'}
            projects={projects}
            machines={machines}
          />
        )}
        {activeModal === 'editar_recorrencia' && (
          <NovaRecorrenciaModal
            onClose={closeModal}
            onSubmit={(updates, applyToFuture) => updateRecurrence(modalData?.id, updates, applyToFuture)}
            initialType={modalData?.type || 'despesa'}
            initialData={modalData}
            projects={projects}
            machines={machines}
          />
        )}
        {(activeModal === 'novo_operador' || activeModal === 'novo_membro_equipe') && (
          <NovoOperadorModal
            onClose={closeModal}
            onSubmit={addTeamMember}
            projects={projects}
            machines={machines}
          />
        )}
        {activeModal === 'editar_colaborador' && modalData && (
          <EditarColaboradorModal
            member={modalData}
            onClose={closeModal}
            onSubmit={updateTeamMember}
            projects={projects}
            machines={machines}
          />
        )}
        {activeModal === 'alterar_status_colaborador' && modalData && (
          <AlterarStatusColaboradorModal
            member={modalData}
            onClose={closeModal}
            onSubmit={updateTeamMemberStatus}
          />
        )}
        {activeModal === 'excluir_colaborador' && modalData && (
          <ExcluirColaboradorModal
            member={modalData}
            onClose={closeModal}
            onConfirm={deleteTeamMember}
          />
        )}
        {activeModal === 'novo_documento' && (
          <NovoDocumentoModal
            onClose={closeModal}
            onSubmit={async (data) => {
              const res = await addDocument(data);
              if (res && !res.success) {
                throw new Error(res.message || 'Falha ao salvar o documento');
              }
              closeModal();
            }}
            machines={machines}
            projects={projects}
            team={team}
            maintenances={maintenances}
            defaultRelatedType={modalData?.relatedType}
            defaultRelatedId={modalData?.relatedId}
          />
        )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
