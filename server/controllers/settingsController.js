const supabase = require('../lib/supabase');

exports.getSetting = async (req, res) => {
  try {
    const { key } = req.params;
    const { data, error } = await supabase
      .from('site_config')
      .select('value')
      .eq('key', key)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    res.json({ value: data ? data.value : '' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSetting = async (req, res) => {
  console.log(`[BACKEND] Updating setting: ${req.params.key}`);
  try {
    const { key } = req.params;
    const { value } = req.body;

    // First try to update
    const { data: updateData, error: updateError } = await supabase
      .from('site_config')
      .update({ value, updated_at: new Date().toISOString() })
      .eq('key', key)
      .select();

    // If no row was updated, insert it
    if (!updateError && updateData && updateData.length === 0) {
      const { data: insertData, error: insertError } = await supabase
        .from('site_config')
        .insert({ key, value })
        .select();
      
      if (insertError) throw insertError;
      return res.json({ success: true, data: insertData[0] });
    }

    if (updateError) throw updateError;
    res.json({ success: true, data: updateData[0] });
  } catch (err) {
    console.error('Settings Update Error:', err);
    res.status(500).json({ message: err.message });
  }
};
