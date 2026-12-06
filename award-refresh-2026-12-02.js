// Recheck the announced 2027 Grammy nominations without changing their event dates.
(function refreshAwardNominations(){
  const state=window.AFRI_EMBEDDED_STATE;
  if(!state)return;
  const checkedAt='2026-12-02T14:44:29.000Z';
  const sourceUrl='https://www.grammy.com/news/2027-grammys-full-nominations-full-winners-nominees-list/';
  const rows=[
    {slug:'asake',work:'Gratitude'},
    {slug:'ayra-starr',work:'Aye Kan (Are You Coming Back?)'},
    {slug:'tems',work:'Big Daddy'},
    {slug:'wizkid',work:'Jogodo'},
    {slug:'asake',work:'Jogodo'}
  ];
  const awards=state.awards||(state.awards={});
  for(const row of rows){
    const records=awards[row.slug]||(awards[row.slug]=[]);
    const record=records.find(x=>x.organisation==='Recording Academy'&&x.year===2027&&x.category==='Best African Music Performance'&&x.work===row.work);
    if(record){record.lastVerifiedAt=checkedAt;record.sourceUrl=sourceUrl;}
    else records.push({name:'Grammy Awards',organisation:'Recording Academy',year:2027,category:'Best African Music Performance',work:row.work,result:'nominee',sourceUrl,lastVerifiedAt:checkedAt,eventDate:'2026-11-16',announcedDate:'2026-11-16',ceremonyDate:'2027-02-07'});
  }
  state.meta.awardsLastAttemptAt=checkedAt;
})()
