'use client';
export default function Error({ reset }) {
  return (<div style={{padding:40,maxWidth:520}}><h2>Something went wrong</h2><p style={{color:'#6f6b63'}}>The page hit an error. Your data was not sent anywhere.</p><button className="p" onClick={reset}>Try again</button></div>);
}
