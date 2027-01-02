// Full Music Canada search for every Current 50 name, plus new TurnTable and RIAA comparisons, 2 January 2027.
(function refreshCertificationChecks(){
  const state=window.AFRI_EMBEDDED_STATE;
  if(!state)return;
  const checkedAt='2027-01-02T13:07:00.000Z';
  const ledger=state.certifications||(state.certifications={});
  // [title, credited artist, format, multiplier (0 is Gold), date that level was first certified]
  const canada={
    'burna-boy':[["Ginger","Wizkid, Burna Boy","song",1,"2026-11-20"],["Dai Dai","Shakira, Burna Boy","song",2,"2026-09-21"],["City Boys","Burna Boy","song",1,"2026-01-28"],["Talibans II","Burna Boy, Byron Messia","song",0,"2026-01-28"],["Tested, Approved & Trusted","Burna Boy","song",0,"2026-01-28"],["Sittin' On Top Of The World (feat. 21 Savage)","Burna Boy","song",0,"2026-01-28"],["On the Low","Burna Boy","song",2,"2026-01-28"],["Gbona","Burna Boy","song",1,"2026-01-28"],["Toni-Ann Singh","Burna Boy","song",0,"2026-01-19"],["Killometre","Burna Boy","song",0,"2026-01-16"],["It's Plenty","Burna Boy","song",1,"2026-01-16"],["Last Last","Burna Boy","song",4,"2026-01-16"],["I Told Them...","Burna Boy","album",0,"2026-01-16"],["Love, Damini","Burna Boy","album",1,"2026-01-16"],["Gum Body (Ft. Jorja Smith)","Burna Boy","song",0,"2023-05-15"],["For My Hand (feat. Ed Sheeran)","Burna Boy","song",2,"2026-01-16"],["African Giant","Burna Boy","album",0,"2022-09-12"],["Ye","Burna Boy","song",1,"2022-04-14"],["Anybody","Burna Boy","song",0,"2022-04-14"],["Simmer (feat. Burna Boy)","Mahalia","song",0,"2025-01-13"],["My Oasis (Ft. Burna Boy)","Sam Smith","song",0,"2023-08-01"],["Location (feat. Burna Boy)","Dave","song",1,"2022-04-14"]],
    'wizkid':[["Joro","Wizkid","song",1,"2026-11-23"],["Brown Skin Girl","Blue Ivy, Saint Jhn, Beyoncé, Wizkid","song",1,"2026-11-23"],["Call Me Every Day","Chris Brown, Wizkid","song",1,"2026-11-20"],["Ginger","Wizkid, Burna Boy","song",1,"2026-11-20"],["Fever","Wizkid","song",0,"2026-11-20"],["2 Sugar (feat. Ayra Starr)","Wizkid","song",0,"2025-11-19"],["Come Closer (feat. Drake)","Wizkid","song",2,"2025-05-29"],["Essence (feat. Tems)","Wizkid","song",3,"2025-05-29"],["Mood (Ft. Buju)","Wizkid","song",0,"2023-07-21"],["Made In Lagos","Wizkid","album",0,"2022-12-13"],["Can't Believe (ft. Ty Dolla $ign & Wizkid)","Kranium","song",0,"2020-10-13"],["Soco (ft. Wizkid, Ceeza Milli, Spotless & Terri)","Starboy","song",0,"2020-09-24"],["Borrowed Love (ft. Swae Lee & Wizkid)","Metro Boomin","song",0,"2020-01-02"],["One Dance (feat. Wizkid & Kyla)","Drake","song",10,"2017-02-08"]],
    'rema':[["Calm Down","Rema Selena Gomez","song",10,"2024-01-31"],["Rave & Roses","Rema","album",1,"2023-07-17"],["Secondhand (feat. Rema)","Don Toliver","song",1,"2026-09-25"]],
    'tems':[["Free Mind","Tems","song",1,"2024-08-27"],["Me & U","Tems","song",0,"2024-05-28"],["Found","Tems","song",0,"2023-10-23"],["Damages","Tems","song",0,"2023-10-23"],["Higher","Tems","song",0,"2023-10-23"],["Essence (feat. Tems)","Wizkid","song",3,"2025-05-29"],["WAIT FOR U (feat. Drake & Tems)","Future","song",2,"2022-11-30"]],
    'omah-lay':[["Soso","Omah Lay","song",1,"2024-07-12"],["Understand","Omah Lay","song",0,"2023-06-15"],["attention","Omah Lay & Justin Bieber","song",0,"2022-12-20"]],
    'bnxn':[["Mood (Ft. BNXN)","Wizkid","song",0,"2023-07-21"]],
    'ayra-starr':[["Commas","Ayra Starr","song",0,"2025-07-03"],["Rush","Ayra Starr","song",1,"2023-07-17"],["2 Sugar (feat. Ayra Starr)","Wizkid","song",0,"2025-11-19"]],
    'tyla':[["Tyla","Tyla","album",1,"2025-07-22"],["Water","Tyla","song",4,"2025-05-20"],["PUSH 2 START","Tyla","song",0,"2025-02-24"],["Truth or Dare","Tyla","song",0,"2024-09-19"],["Jump","Tyla, Gunna & Skillibeng","song",0,"2024-07-02"]],
    'davido':[["If","Davido","song",1,"2022-04-14"],["FEEL","Davido","song",0,"2025-05-07"],["UNAVAILABLE (feat. Musa Keys)","Davido","song",1,"2025-01-13"],["Risky","Davido, Popcaan","song",0,"2025-01-13"],["Fall","Davido","song",1,"2023-10-23"],["Blow My Mind","Davido x Chris Brown","song",0,"2023-02-07"]],
    'sarz':[["Monalisa","Lojay X Sarz","song",0,"2023-03-30"]],
    'ckay':[["Emiliana","Ckay","song",0,"2022-08-18"],["Love Nwantiti (Ah Ah Ah)","Ckay","song",4,"2022-08-18"]],
    'oxlade':[["Ku Lo Sa","Oxlade","song",2,"2024-09-16"]],
    'lojay':[["Monalisa","Lojay X Sarz","song",0,"2023-03-30"]],
    'amaarae':[["SAD GIRLZ LUV MONEY","Amaarae","song",1,"2023-06-08"]]
  };
  const key=title=>title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\(.*?\)/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
  let added=0,changed=0;
  for(const [slug,awards] of Object.entries(canada)){
    const records=ledger[slug]||(ledger[slug]=[]);
    for(const [title,creditedArtist,format,level,certificationDate] of awards){
      const record={title,creditedArtist,format,tier:level===0?'Gold':level===1?'Platinum':level>=10?'Diamond':'Multi-Platinum',multiplier:level>=10?level/10:level||1,market:'Canada',authority:'Music Canada',certificationDate,sourceUrl:'https://musiccanada.com/gold-platinum/?_gp_search='+encodeURIComponent(slug.replace(/-/g,' ')),lastVerifiedAt:checkedAt};
      const match=records.find(r=>r.authority==='Music Canada'&&r.format===format&&key(r.title)===key(title));
      if(!match){records.push(record);added++;continue;}
      if(match.tier!==record.tier||match.multiplier!==record.multiplier)changed++;
      Object.assign(match,record);
    }
  }
  for(const records of Object.values(ledger))for(const record of records)
    if(record.authority==='TurnTable Charts'||record.authority==='RIAA')record.lastVerifiedAt=checkedAt;
  state.meta.certificationsCheckedAt=checkedAt;
  state.meta.certificationsLastAttemptAt=checkedAt;
  state.meta.certificationProviderChecks={
    ...(state.meta.certificationProviderChecks||{}),
    'TurnTable Charts':{checkedAt,status:'revalidated',newMatches:0,note:'All 500 register entries compared on 2 Jan 2027. Nothing is missing. The latest listed certification date remains 6 Feb 2026.'},
    'RIAA':{checkedAt,status:'artist_searches_checked',newMatches:0,note:'All Current 50 names searched on 2 Jan 2027. No new standard awards. Latin Platino awards use a different threshold and are not shown.'},
    'Music Canada':{checkedAt,status:'artist_searches_checked',newMatches:added,updated:changed,note:'All Current 50 names searched on 2 Jan 2027. The highest level of each title is shown, including features.'}
  };
})();
