import {REPLAY_DATA} from './replay-data.js?v=20261210';

export {REPLAY_DATA};
export const REPLAY_ENABLED = true;
export const REPLAY_SOURCE = 'recorded_replay';

// Chart values come from the workbook. Publication is gated by a completed live scan.
export function replayPoint(entry,index,collection={}){
  return {
    roundNumber:index+1,timeSeconds:entry.timeSeconds,concentration:entry.concentration,
    sourceRound:entry.sourceRound,sourceTiming:structuredClone(entry.timing),
    sourceResultOffsetMs:entry.showAtMs,
    replayElapsedMs:collection.shownAt?.elapsedMs,
    replayResultShownUTC:collection.shownAt?.utc||new Date().toISOString(),
    collectionTiming:structuredClone(collection.timing||{}),
    collectionValidSamples:collection.validSamples,
    collectionDeviceRoundIndex:collection.deviceRoundIndex,
  };
}

export function buildReplayCsv(record){
  const header=['Round','Time_s','Concentration_percent','Data_Source','Source_File','Source_Round',
    'Source_Start_Command_Time_UTC','Source_Start_Command_Ack_Time_UTC','Source_Data_Complete_Time_UTC',
    'Source_Inference_Start_Time_UTC','Source_Result_Ready_Time_UTC','Source_Acquisition_Elapsed_ms',
    'Source_Inference_Elapsed_ms','Source_Data_To_Inference_Start_ms','Source_Total_Response_Elapsed_ms',
    'Replay_Started_Time_UTC','Replay_Result_Shown_Time_UTC','Source_Result_Offset_ms','Replay_Elapsed_ms',
    'Hardware_Synchronized','Collection_Start_Command_Time_UTC','Collection_Start_Command_Ack_Time_UTC',
    'Collection_Data_Complete_Time_UTC','Collection_Elapsed_ms','Collection_Valid_Samples','Collection_Device_Round_Index'];
  const duration=(a,b)=>a&&b&&Number.isFinite(a.elapsedMs)&&Number.isFinite(b.elapsedMs)?(b.elapsedMs-a.elapsedMs).toFixed(3):'';
  const rows=[header,...record.points.map(point=>{
    const t=point.sourceTiming||{},c=point.collectionTiming||{};
    return [point.roundNumber,point.timeSeconds,point.concentration,REPLAY_SOURCE,
      record.sourceMetadata?.file||REPLAY_DATA.sourceFile,point.sourceRound,
      t.startCommand?.utc,t.startCommandAck?.utc,t.dataComplete?.utc,t.inferenceStart?.utc,t.resultReady?.utc,
      duration(t.startCommand,t.dataComplete),duration(t.inferenceStart,t.resultReady),
      duration(t.dataComplete,t.inferenceStart),duration(t.startCommand,t.resultReady),
      new Date(record.startedAt).toISOString(),point.replayResultShownUTC,
      point.sourceResultOffsetMs??point.replayOffsetMs,point.replayElapsedMs,
      record.hardwareSynchronized?1:0,c.startCommand?.utc,c.startCommandAck?.utc,c.dataComplete?.utc,
      duration(c.startCommand,c.dataComplete),point.collectionValidSamples,point.collectionDeviceRoundIndex];
  })];
  const cell=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
  return '\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n');
}
