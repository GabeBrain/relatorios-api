import {useEffect,useRef,useState} from 'react';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {Label} from '@/components/ui/label';
import {Button} from '@/components/ui/button';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {BrainLoadingState} from '@/components/feedback/BrainLoadingState';
import {readFortalezaPhoto} from '../fortaleza/monthly-closing';
import {createMaceioTeam,type MaceioTeam} from './team';

export function MaceioTeamEditor({value,onChange,onPreview}:{value:MaceioTeam;onChange:(next:MaceioTeam)=>void;onPreview:()=>void}) {
  const [index,setIndex]=useState(0),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const version=useRef(0),latest=useRef(value);latest.current=value;
  useEffect(()=>()=>{version.current++;},[]);
  const person=value[index];
  const update=(patch:Partial<MaceioTeam[number]>)=>onChange(latest.current.map((entry,i)=>i===index?{...entry,...patch}:entry));
  const invalidate=()=>{version.current++;setLoading(false);setError('');};
  return <details className="rounded-lg border bg-card p-4"><summary className="cursor-pointer font-semibold">Personalizar equipe técnica</summary><div className="mt-4 space-y-4">
    <p className="text-sm text-muted-foreground">Altere nomes, cargos e fotos para esta prévia e seu PowerPoint. Fotos ficam somente na memória desta página. Trocar o período ou sair da página restaura a referência.</p>
    <div className="space-y-2"><Label htmlFor="maceio-team-person">Integrante</Label><Select value={String(index)} onValueChange={next=>{invalidate();setIndex(Number(next));}}><SelectTrigger id="maceio-team-person"><SelectValue/></SelectTrigger><SelectContent>{value.map((entry,i)=><SelectItem key={i} value={String(i)}>{i+1} · {entry.name||'Sem nome'}</SelectItem>)}</SelectContent></Select></div>
    <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="maceio-team-name">Nome</Label><Input id="maceio-team-name" maxLength={48} value={person.name} onChange={e=>update({name:e.target.value})}/></div><div className="space-y-2"><Label htmlFor="maceio-team-role">Cargo</Label><Textarea id="maceio-team-role" maxLength={75} rows={2} value={person.role} onChange={e=>update({role:e.target.value})}/></div></div>
    <div className="space-y-2"><Label htmlFor="maceio-team-photo">Foto · PNG, JPG ou WebP, até 2 MB</Label><Input id="maceio-team-photo" type="file" accept="image/png,image/jpeg,image/webp" disabled={loading} onChange={async e=>{
      const file=e.target.files?.[0];e.target.value='';if(!file)return;
      const current=++version.current;setLoading(true);setError('');
      try{const photo=await readFortalezaPhoto(file);if(version.current===current)update({photo});}
      catch(cause){if(version.current===current)setError(cause instanceof Error?cause.message:'Não foi possível preparar a foto.');}
      finally{if(version.current===current)setLoading(false);}
    }}/></div>
    {loading&&<BrainLoadingState variant="field" title="Preparando foto"/>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={onPreview}>Ver equipe técnica</Button><Button variant="outline" onClick={()=>{invalidate();update({visible:!person.visible});}}>{person.visible?'Ocultar integrante':'Mostrar integrante'}</Button><Button variant="outline" onClick={()=>{invalidate();update({photo:null});}}>Remover foto</Button><Button variant="outline" onClick={()=>{invalidate();update(createMaceioTeam()[index]);}}>Restaurar referência</Button></div>
  </div></details>;
}
