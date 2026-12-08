'use client';

import React, { useState, useEffect } from 'react';
import { X, Battery, AlertCircle } from 'lucide-react';
import {
  Product,
  TipoProduto,
  PoloBateria,
  AplicacaoBateria,
  TecnologiaBateria,
} from '@/lib/db';
import { Button } from './ui/Button';
import { Input, Select } from './ui/Input';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
  defaultTipo?: TipoProduto;
  onSaved: () => void;
}

export default function ProductModal({
  isOpen,
  onClose,
  productToEdit,
  defaultTipo = 'NOVA',
  onSaved,
}: ProductModalProps) {
  const [tipo, setTipo] = useState<TipoProduto>(defaultTipo);
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [amperagem, setAmperagem] = useState<number>(60);
  const [voltagem, setVoltagem] = useState('12V');
  const [cca, setCca] = useState<number>(460);
  const [polo, setPolo] = useState<PoloBateria>('DIREITO');
  const [aplicacao, setAplicacao] = useState<AplicacaoBateria>('CARRO');
  const [tecnologia, setTecnologia] = useState<TecnologiaBateria>('SLI');
  const [saudePct, setSaudePct] = useState<number>(100);
  const [garantiaMeses, setGarantiaMeses] = useState<number>(24);
  const [precoCusto, setPrecoCusto] = useState<number>(0);
  const [precoVenda, setPrecoVenda] = useState<number>(0);
  const [estoque, setEstoque] = useState<number>(5);
  const [estoqueMinimo, setEstoqueMinimo] = useState<number>(2);
  const [imagemUrl, setImagemUrl] = useState('/logo.png');
  const [descricao, setDescricao] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (productToEdit) {
      setTipo(productToEdit.tipo);
      setMarca(productToEdit.marca);
      setModelo(productToEdit.modelo);
      setAmperagem(productToEdit.amperagem);
      setVoltagem(productToEdit.voltagem);
      setCca(productToEdit.cca);
      setPolo(productToEdit.polo);
      setAplicacao(productToEdit.aplicacao);
      setTecnologia(productToEdit.tecnologia);
      setSaudePct(productToEdit.saudePct);
      setGarantiaMeses(productToEdit.garantiaMeses);
      setPrecoCusto(productToEdit.precoCusto);
      setPrecoVenda(productToEdit.precoVenda);
      setEstoque(productToEdit.estoque);
      setEstoqueMinimo(productToEdit.estoqueMinimo);
      setImagemUrl(productToEdit.imagemUrl || '/logo.png');
      setDescricao(productToEdit.descricao || '');
    } else {
      setTipo(defaultTipo);
      setMarca('');
      setModelo('');
      setAmperagem(60);
      setVoltagem('12V');
      setCca(460);
      setPolo('DIREITO');
      setAplicacao('CARRO');
      setTecnologia('SLI');
      setSaudePct(defaultTipo === 'SEMI_NOVA' ? 85 : 100);
      setGarantiaMeses(defaultTipo === 'SEMI_NOVA' ? 3 : 24);
      setPrecoCusto(0);
      setPrecoVenda(0);
      setEstoque(5);
      setEstoqueMinimo(2);
      setImagemUrl('/logo.png');
      setDescricao('');
    }
    setErrorMsg('');
  }, [productToEdit, defaultTipo, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marca || !modelo || precoVenda <= 0) {
      setErrorMsg('Preencha a Marca, Modelo e um Preço de Venda válido.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        tipo,
        marca,
        modelo,
        amperagem,
        voltagem,
        cca,
        polo,
        aplicacao,
        tecnologia,
        saudePct,
        garantiaMeses,
        precoCusto,
        precoVenda,
        estoque,
        estoqueMinimo,
        imagemUrl,
        descricao,
      };

      const url = productToEdit ? `/api/produtos/${productToEdit.id}` : '/api/produtos';
      const method = productToEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar produto');

      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro inesperado.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[20px] border border-line bg-card p-6 text-ink shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-limebrand-soft text-limebrand-fg dark:text-limebrand">
              <Battery className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                {productToEdit ? 'Editar bateria' : 'Cadastrar bateria'}
              </h2>
              <p className="text-xs text-ink-secondary">
                Preencha os dados técnicos e comerciais do produto.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-[12px] border border-negative/30 bg-negative/10 p-3 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoProduto)}
            >
              <option value="NOVA">Nova</option>
              <option value="SEMI_NOVA">Semi-nova</option>
            </Select>

            <Input
              label="Marca *"
              placeholder="Ex: MOURA"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              required
            />

            <Input
              label="Modelo *"
              placeholder="Ex: M60AD"
              value={modelo}
              onChange={(e) => setModelo(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Amperagem (Ah)"
              type="number"
              value={amperagem}
              onChange={(e) => setAmperagem(Number(e.target.value))}
            />
            <Input
              label="Voltagem"
              value={voltagem}
              onChange={(e) => setVoltagem(e.target.value)}
            />
            <Input
              label="CCA"
              type="number"
              value={cca}
              onChange={(e) => setCca(Number(e.target.value))}
            />
            <Select
              label="Polo"
              value={polo}
              onChange={(e) => setPolo(e.target.value as PoloBateria)}
            >
              <option value="DIREITO">Direito</option>
              <option value="ESQUERDO">Esquerdo</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Aplicação"
              value={aplicacao}
              onChange={(e) => setAplicacao(e.target.value as AplicacaoBateria)}
            >
              <option value="CARRO">Carro</option>
              <option value="MOTO">Moto</option>
              <option value="CAMINHAO">Caminhão</option>
              <option value="ESTACIONARIA">Estacionária</option>
              <option value="SOM">Som Automotivo</option>
            </Select>

            <Select
              label="Tecnologia"
              value={tecnologia}
              onChange={(e) => setTecnologia(e.target.value as TecnologiaBateria)}
            >
              <option value="SLI">SLI (Convencional)</option>
              <option value="EFB">EFB (Start-Stop)</option>
              <option value="AGM">AGM (Start-Stop)</option>
              <option value="GEL">GEL</option>
            </Select>

            <Input
              label="Garantia (meses)"
              type="number"
              value={garantiaMeses}
              onChange={(e) => setGarantiaMeses(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Preço custo (R$)"
              type="number"
              step="0.01"
              value={precoCusto}
              onChange={(e) => setPrecoCusto(Number(e.target.value))}
            />
            <Input
              label="Preço venda (R$) *"
              type="number"
              step="0.01"
              value={precoVenda}
              onChange={(e) => setPrecoVenda(Number(e.target.value))}
              required
            />
            <Input
              label="Estoque atual"
              type="number"
              value={estoque}
              onChange={(e) => setEstoque(Number(e.target.value))}
            />
            <Input
              label="Estoque mínimo"
              type="number"
              value={estoqueMinimo}
              onChange={(e) => setEstoqueMinimo(Number(e.target.value))}
            />
          </div>

          {tipo === 'SEMI_NOVA' && (
            <Input
              label="Saúde da bateria (%)"
              type="number"
              min={0}
              max={100}
              value={saudePct}
              onChange={(e) => setSaudePct(Number(e.target.value))}
            />
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink">Descrição</label>
            <textarea
              rows={2}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Informações adicionais da bateria..."
              className="w-full rounded-[12px] border border-line bg-card p-3 text-sm text-ink placeholder:text-ink-secondary/70 focus:border-ink-metric focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Salvando...' : productToEdit ? 'Salvar alterações' : 'Cadastrar bateria'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
