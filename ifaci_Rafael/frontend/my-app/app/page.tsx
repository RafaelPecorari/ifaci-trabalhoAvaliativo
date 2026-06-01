"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type DeviceStatus = "online" | "offline" | "alerta";

interface Dispositivo {
  id: string;
  nome: string;
  statusDispositivo: DeviceStatus;
  conexaoAtiva: boolean;
  travaLiberada: boolean;
  ultimaAtualizacao?: string;
  sensores: {
    temperatura: number;
    pressao: number;
    umidade: number;
    sensorPresenca: boolean;
    releSeguranca: boolean;
  };
}

const API_URL = "http://localhost:8081";

const normalizar = (item: any, index: number): Dispositivo => ({
  id: item.id || `EQP-${String(index + 1).padStart(3, "0")}`,
  nome: item.nome || `Equipamento ${index + 1}`,
  statusDispositivo:
    item.statusDispositivo || (item.conexaoAtiva ? "online" : "offline"),
  conexaoAtiva: Boolean(item.conexaoAtiva),
  travaLiberada: Boolean(item.travaLiberada),
  ultimaAtualizacao: item.ultimaAtualizacao || new Date().toISOString(),
  sensores: {
    temperatura: Number(item.sensores?.temperatura ?? 0),
    pressao: Number(item.sensores?.pressao ?? 0),
    umidade: Number(item.sensores?.umidade ?? 0),
    sensorPresenca: Boolean(item.sensores?.sensorPresenca),
    releSeguranca: Boolean(item.sensores?.releSeguranca),
  },
});

export default function Home() {
  const [devices, setDevices] = useState<Dispositivo[]>([]);
  const [loading, setLoading] = useState(true);
  const [acao, setAcao] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setLoading(true);
      const resposta = await fetch(`${API_URL}/devices`);
      const json = await resposta.json();
      setDevices(Array.isArray(json) ? json.map(normalizar) : []);
    } catch (error) {
      console.error("Erro ao carregar dispositivos:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const resumo = useMemo(
    () => ({
      total: devices.length,
      online: devices.filter((d) => d.conexaoAtiva).length,
      offline: devices.filter((d) => !d.conexaoAtiva).length,
      reles: devices.filter((d) => d.travaLiberada).length,
    }),
    [devices]
  );

  const apagarTudo = async () => {
    if (!confirm("Deseja apagar todos os dispositivos?")) return;

    try {
      setAcao("limpar");
      await fetch(`${API_URL}/destroy`, { method: "DELETE" });
      setDevices([]);
    } finally {
      setAcao(null);
    }
  };

  const apagarDevice = async (id: string) => {
    if (!confirm(`Deseja excluir o equipamento ${id}?`)) return;

    try {
      setAcao(`delete-${id}`);
      await fetch(`${API_URL}/devices/${id}`, { method: "DELETE" });
      setDevices((lista) => lista.filter((item) => item.id !== id));
    } finally {
      setAcao(null);
    }
  };

  const alternarConexao = async (device: Dispositivo) => {
    try {
      setAcao(`conexao-${device.id}`);
      await fetch(`${API_URL}/devices/${device.id}/conexao`, {
        method: "PATCH",
      });

      setDevices((lista) =>
        lista.map((item) => {
          if (item.id !== device.id) return item;

          const novaConexao = !item.conexaoAtiva;

          return {
            ...item,
            conexaoAtiva: novaConexao,
            statusDispositivo: novaConexao ? "online" : "offline",
            ultimaAtualizacao: new Date().toISOString(),
          };
        })
      );
    } finally {
      setAcao(null);
    }
  };

  const alternarRele = async (id: string) => {
    try {
      setAcao(`rele-${id}`);
      await fetch(`${API_URL}/devices/${id}/trava`, { method: "PATCH" });

      setDevices((lista) =>
        lista.map((item) =>
          item.id === id
            ? {
                ...item,
                travaLiberada: !item.travaLiberada,
                ultimaAtualizacao: new Date().toISOString(),
              }
            : item
        )
      );
    } finally {
      setAcao(null);
    }
  };

  useEffect(() => {
    carregar();
  }, [carregar]);

  return (
    <main className="min-h-screen bg-[#0f172a] text-slate-100">
      <div className="grid min-h-screen lg:grid-cols-[320px_1fr]">
        <aside className="border-r border-white/10 bg-slate-950 px-6 py-8">
          <div className="mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-cyan-400">
              IFACI
            </p>
            <h1 className="mt-3 text-3xl font-black leading-tight">
              Central de Equipamentos
            </h1>
            <p className="mt-3 text-sm text-slate-400">
              Controle industrial de sensores, conexões e relés.
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl bg-cyan-400 p-5 text-slate-950">
              <p className="text-sm font-bold">Dispositivos cadastrados</p>
              <p className="mt-2 text-5xl font-black">{resumo.total}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-xs text-slate-400">Online</p>
                <p className="text-3xl font-black text-emerald-300">
                  {resumo.online}
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-xs text-slate-400">Offline</p>
                <p className="text-3xl font-black text-rose-300">
                  {resumo.offline}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-slate-400">Relés acionados</p>
              <p className="text-3xl font-black text-amber-300">
                {resumo.reles}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3">
            <button
              onClick={carregar}
              disabled={loading}
              className="rounded-2xl bg-white px-5 py-3 font-bold text-slate-950 transition hover:bg-cyan-100 disabled:opacity-50"
            >
              Atualizar dados
            </button>

            <button
              onClick={apagarTudo}
              disabled={acao === "limpar"}
              className="rounded-2xl border border-red-400/40 px-5 py-3 font-bold text-red-300 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
            >
              Limpar dispositivos
            </button>
          </div>
        </aside>

        <section className="px-6 py-8 md:px-10">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                Painel operacional
              </p>
              <h2 className="text-4xl font-black">Monitoramento em tempo real</h2>
            </div>

            <p className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
              API: localhost:8081
            </p>
          </div>

          {loading && devices.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
              Carregando equipamentos...
            </div>
          )}

          {!loading && devices.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
              <p className="text-xl font-bold">Nenhum equipamento encontrado.</p>
              <p className="mt-2 text-slate-400">
                Cadastre um dispositivo pelo Postman para aparecer aqui.
              </p>
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-2">
            {devices.map((device) => (
              <article
                key={device.id}
                className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.06] shadow-2xl shadow-black/20"
              >
                <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                  <div>
                    <h3 className="text-2xl font-black">{device.nome}</h3>
                    <p className="text-sm text-slate-400">ID: {device.id}</p>
                  </div>

                  <span
                    className={`rounded-full px-4 py-2 text-xs font-black uppercase ${
                      device.conexaoAtiva
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-slate-700 text-slate-200"
                    }`}
                  >
                    {device.conexaoAtiva ? "Online" : "Offline"}
                  </span>
                </div>

                <div className="grid gap-4 p-6 sm:grid-cols-3">
                  <div className="rounded-2xl bg-slate-950/70 p-4">
                    <p className="text-sm text-slate-400">Temperatura</p>
                    <p className="mt-2 text-3xl font-black">
                      {device.sensores.temperatura.toFixed(1)}°
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-950/70 p-4">
                    <p className="text-sm text-slate-400">Pressão</p>
                    <p className="mt-2 text-3xl font-black">
                      {device.sensores.pressao.toFixed(1)}
                      <span className="text-base text-slate-400"> bar</span>
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-950/70 p-4">
                    <p className="text-sm text-slate-400">Umidade</p>
                    <p className="mt-2 text-3xl font-black">
                      {device.sensores.umidade.toFixed(0)}
                      <span className="text-base text-slate-400">%</span>
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 px-6 pb-6 md:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-sm text-slate-400">Sensor de presença</p>
                    <p className="mt-2 text-xl font-black">
                      {device.sensores.sensorPresenca ? "Detectado" : "Sem presença"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-sm text-slate-400">Relé de segurança</p>
                    <p className="mt-2 text-xl font-black">
                      {device.travaLiberada ? "Ligado" : "Desligado"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-white/10 px-6 py-5 md:flex-row md:items-center md:justify-between">
                  <p className="text-sm text-slate-400">
                    Última atualização:{" "}
                    <span className="font-semibold text-slate-200">
                      {device.ultimaAtualizacao
                        ? new Date(device.ultimaAtualizacao).toLocaleString(
                            "pt-BR"
                          )
                        : "Sem registro"}
                    </span>
                  </p>

                  <div className="flex gap-2">
                    <button
                      onClick={() => alternarConexao(device)}
                      disabled={acao === `conexao-${device.id}`}
                      className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-black text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
                    >
                      {device.conexaoAtiva ? "Desconectar" : "Conectar"}
                    </button>

                    <button
                      onClick={() => alternarRele(device.id)}
                      disabled={acao === `rele-${device.id}`}
                      className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
                    >
                      {device.travaLiberada ? "Desligar relé" : "Ligar relé"}
                    </button>

                    <button
                      onClick={() => apagarDevice(device.id)}
                      disabled={acao === `delete-${device.id}`}
                      className="rounded-xl bg-red-500 px-4 py-2 text-sm font-black text-white transition hover:bg-red-400 disabled:opacity-50"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}